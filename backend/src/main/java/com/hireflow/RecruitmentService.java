package com.hireflow;
import static com.hireflow.Models.*;
import java.time.*;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@org.springframework.context.annotation.Profile("!supabase-auth")
@Service
class RecruitmentService {
 private final JdbcClient jdbc;
 RecruitmentService(JdbcClient jdbc){this.jdbc=jdbc;}
 static ResponseStatusException error(HttpStatus status,String text){return new ResponseStatusException(status,text);}
 static String safe(String s){return s==null?"":s.strip();}
 static final List<String> FLOW=List.of("Applied","Under Review","Shortlisted","Interview","Offer","Hired");
 static boolean allowed(String from,String to){
  if(from.equals(to))return true;
  if(Set.of("Hired","Rejected","Withdrawn").contains(from))return false;
  if(Set.of("Rejected","Withdrawn").contains(to))return true;
  return FLOW.contains(from)&&FLOW.contains(to)&&FLOW.indexOf(to)==FLOW.indexOf(from)+1;
 }
 static Match match(String required,String resume){
  var unique=Arrays.stream(required.split(",")).map(String::trim).filter(s->!s.isBlank()).distinct().toList();
  String text=resume.toLowerCase(Locale.ROOT);
  List<String> found=unique.stream().filter(s->text.contains(s.toLowerCase(Locale.ROOT))).toList();
  return new Match(unique.isEmpty()?0:(int)Math.round(found.size()*100.0/unique.size()),found,unique.stream().filter(s->!found.contains(s)).toList());
 }
 static final RowMapper<Account> ACCOUNT=(rs,n)->new Account(rs.getLong("id"),rs.getString("email"),rs.getString("name"),rs.getString("role"),rs.getObject("organization_id",Long.class),rs.getString("headline"),rs.getString("location"),rs.getString("skills"));
 static final RowMapper<Job> JOB=(rs,n)->new Job(rs.getLong("id"),rs.getString("title"),rs.getString("department"),rs.getString("location"),rs.getString("work_type"),rs.getString("salary"),rs.getString("status"),rs.getString("skills"),rs.getString("description"),rs.getObject("created_on",LocalDate.class),rs.getString("company"));
 static final RowMapper<Application> APPLICATION=(rs,n)->new Application(rs.getLong("id"),rs.getString("candidate"),rs.getString("email"),rs.getLong("job_id"),rs.getString("stage"),rs.getObject("score",Integer.class),rs.getObject("created_on",LocalDate.class));
 static final RowMapper<Interview> INTERVIEW=(rs,n)->new Interview(rs.getLong("id"),rs.getLong("application_id"),rs.getString("candidate"),rs.getLong("job_id"),rs.getObject("scheduled_at",LocalDateTime.class),rs.getString("interview_type"),rs.getString("meeting_link"),rs.getString("status"));
 static final String JOB_SQL="select j.*,o.name as company from jobs j join organizations o on o.id=j.organization_id";
 static final String APP_SQL="select a.*,u.name as candidate,u.email from applications a join app_users u on u.id=a.candidate_id join jobs j on j.id=a.job_id";
 static final String INTERVIEW_SQL="select i.*,a.job_id,u.name as candidate from interviews i join applications a on a.id=i.application_id join app_users u on u.id=a.candidate_id join jobs j on j.id=a.job_id";
 Account account(String email){return jdbc.sql("select * from app_users where email=:email").param("email",email).query(ACCOUNT).optional().orElseThrow(()->error(HttpStatus.UNAUTHORIZED,"Sign in required"));}
 static void recruiter(Account u){if(!"RECRUITER".equals(u.role())||u.organizationId()==null)throw error(HttpStatus.FORBIDDEN,"Recruiter access required");}
 static void candidate(Account u){if(!"CANDIDATE".equals(u.role()))throw error(HttpStatus.FORBIDDEN,"Candidate access required");}
 List<Job> publicJobs(){return jdbc.sql(JOB_SQL+" where j.status='Published' order by j.created_on desc,j.id desc").query(JOB).list();}
 Job ownedJob(Account u,long id){recruiter(u);return jdbc.sql(JOB_SQL+" where j.id=:id and j.organization_id=:org").param("id",id).param("org",u.organizationId()).query(JOB).optional().orElseThrow(()->error(HttpStatus.NOT_FOUND,"Job not found"));}
 @Transactional(readOnly=true) Board board(Account u){
  boolean r="RECRUITER".equals(u.role());
  List<Job> jobs=r?jdbc.sql(JOB_SQL+" where j.organization_id=:org order by j.created_on desc,j.id desc").param("org",u.organizationId()).query(JOB).list():jdbc.sql(JOB_SQL+" where j.status='Published' or j.id in(select job_id from applications where candidate_id=:id) order by j.created_on desc,j.id desc").param("id",u.id()).query(JOB).list();
  List<Application> apps=r?jdbc.sql(APP_SQL+" where j.organization_id=:org order by a.created_on desc,a.id desc").param("org",u.organizationId()).query(APPLICATION).list():jdbc.sql(APP_SQL+" where a.candidate_id=:id order by a.created_on desc,a.id desc").param("id",u.id()).query(APPLICATION).list();
  List<Interview> interviews=r?jdbc.sql(INTERVIEW_SQL+" where j.organization_id=:org order by i.scheduled_at").param("org",u.organizationId()).query(INTERVIEW).list():jdbc.sql(INTERVIEW_SQL+" where a.candidate_id=:id order by i.scheduled_at").param("id",u.id()).query(INTERVIEW).list();
  var saved=r?List.<Long>of():jdbc.sql("select job_id from saved_jobs where candidate_id=:id").param("id",u.id()).query(Long.class).list();
  return new Board(u,jobs,apps,interviews,saved);
 }
 @Transactional void createJob(Account u,NewJob j){
  recruiter(u);jdbc.sql("insert into jobs(organization_id,title,department,location,work_type,salary,status,skills,description) values(:org,:title,:dept,:location,:type,:salary,:status,:skills,:description)")
   .param("org",u.organizationId()).param("title",j.title().strip()).param("dept",j.department().strip()).param("location",j.location().strip()).param("type",j.type()).param("salary",safe(j.salary())).param("status",j.status()).param("skills",j.skills().strip()).param("description",j.description().strip()).update();
 }
 @Transactional void jobStatus(Account u,long id,String status){
  ownedJob(u,id);jdbc.sql("update jobs set status=:status where id=:id and organization_id=:org").param("status",status).param("id",id).param("org",u.organizationId()).update();
 }
 @Transactional void apply(Account u,long id){
  candidate(u);
  var status=jdbc.sql("select status from jobs where id=:id for update").param("id",id).query(String.class).optional().orElseThrow(()->error(HttpStatus.NOT_FOUND,"Job not found"));
  if(!status.equals("Published"))throw error(HttpStatus.CONFLICT,"Job is not accepting applications");
  try{
   jdbc.sql("insert into applications(job_id,candidate_id,stage) values(:job,:candidate,'Applied')").param("job",id).param("candidate",u.id()).update();
  }catch(DuplicateKeyException e){throw error(HttpStatus.CONFLICT,"You have already applied for this job");}
  long app=jdbc.sql("select id from applications where job_id=:job and candidate_id=:candidate").param("job",id).param("candidate",u.id()).query(Long.class).single();
  history(app,u.id(),null,"Applied");
 }
 void history(long application,long actor,String prior,String next){
  jdbc.sql("insert into application_history(application_id,actor_id,previous_stage,new_stage) values(:id,:actor,:prior,:next)").param("id",application).param("actor",actor).param("prior",prior).param("next",next).update();
 }
 Application accessibleApp(Account u,long id){
  boolean r="RECRUITER".equals(u.role());if(r)recruiter(u);else candidate(u);
  // Lock the application row while the transaction changes its stage.
  String key=r?"j.organization_id":"a.candidate_id";long value=r?u.organizationId():u.id();
  jdbc.sql("select a.id from applications a join jobs j on j.id=a.job_id where a.id=:id and "+key+"=:value for update").param("id",id).param("value",value).query(Long.class).optional().orElseThrow(()->error(HttpStatus.NOT_FOUND,"Application not found"));
  return jdbc.sql(APP_SQL+" where a.id=:id and "+key+"=:value").param("id",id).param("value",value).query(APPLICATION).single();
 }
 @Transactional void move(Account u,long id,String next){
  var current=accessibleApp(u,id);
  if("CANDIDATE".equals(u.role())&&!next.equals("Withdrawn"))throw error(HttpStatus.FORBIDDEN,"Candidates may only withdraw applications");
  if("RECRUITER".equals(u.role())&&next.equals("Withdrawn"))throw error(HttpStatus.FORBIDDEN,"Only the candidate can withdraw");
  transition(u,current,next);
 }
 private void transition(Account u,Application current,String next){
  if(!allowed(current.stage(),next))throw error(HttpStatus.CONFLICT,"Invalid recruitment stage transition");
  if(!current.stage().equals(next)){
   jdbc.sql("update applications set stage=:stage where id=:id").param("stage",next).param("id",current.id()).update();
   history(current.id(),u.id(),current.stage(),next);
  }
 }
 @Transactional void schedule(Account u,NewInterview i){
  recruiter(u);var app=accessibleApp(u,i.applicationId());
  if(!Set.of("Shortlisted","Interview").contains(app.stage()))throw error(HttpStatus.CONFLICT,"Candidate must be shortlisted");
  if(i.date().isBefore(LocalDateTime.now()))throw error(HttpStatus.BAD_REQUEST,"Interview must be scheduled in the future");
  if(!safe(i.link()).isEmpty()&&!safe(i.link()).matches("https?://[^\\s]+"))throw error(HttpStatus.BAD_REQUEST,"Meeting link must use HTTP or HTTPS");
  long clashes=jdbc.sql("select count(*) from interviews i join applications a on a.id=i.application_id join jobs j on j.id=a.job_id where j.organization_id=:org and i.scheduled_at=:date and i.status='Scheduled'").param("org",u.organizationId()).param("date",i.date()).query(Long.class).single();
  if(clashes>0)throw error(HttpStatus.CONFLICT,"An interview is already scheduled at this time");
  jdbc.sql("insert into interviews(application_id,scheduled_at,interview_type,meeting_link) values(:app,:date,:type,:link)").param("app",app.id()).param("date",i.date()).param("type",i.type()).param("link",safe(i.link())).update();
  transition(u,app,"Interview");
 }
 @Transactional void saveJob(Account u,long id){
  candidate(u);
  int deleted=jdbc.sql("delete from saved_jobs where candidate_id=:id and job_id=:job").param("id",u.id()).param("job",id).update();
  if(deleted==0){
   if(jdbc.sql("select id from jobs where id=:id and status='Published'").param("id",id).query(Long.class).optional().isEmpty())throw error(HttpStatus.NOT_FOUND,"Job not found");
   jdbc.sql("insert into saved_jobs(candidate_id,job_id) values(:id,:job)").param("id",u.id()).param("job",id).update();
  }
 }
 void profile(Account u,Profile p){
  jdbc.sql("update app_users set name=:name,headline=:headline,location=:location,skills=:skills where id=:id").param("name",p.name().strip()).param("headline",p.headline()==null?u.headline():safe(p.headline())).param("location",p.location()==null?u.location():safe(p.location())).param("skills",p.skills()==null?u.skills():safe(p.skills())).param("id",u.id()).update();
 }
 Match analyze(Account u,Resume r){
  candidate(u);String skills=jdbc.sql("select skills from jobs where id=:id and status='Published'").param("id",r.jobId()).query(String.class).optional().orElseThrow(()->error(HttpStatus.NOT_FOUND,"Job not found"));
  return match(skills,r.resume());
 }
}
