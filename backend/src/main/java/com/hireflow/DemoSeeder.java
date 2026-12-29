package com.hireflow;
import java.time.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@org.springframework.context.annotation.Profile("!supabase-auth")
@Component
@ConditionalOnProperty(name="app.demo",havingValue="true")
class DemoSeeder implements CommandLineRunner{
 private final JdbcClient jdbc;private final PasswordEncoder encoder;
 DemoSeeder(JdbcClient jdbc,PasswordEncoder encoder){this.jdbc=jdbc;this.encoder=encoder;}
 @Override @Transactional public void run(String... args){
  if(jdbc.sql("select count(*) from organizations").query(Long.class).single()>0)return;
  jdbc.sql("insert into organizations(name) values('Northstar Studio')").update();
  long org=jdbc.sql("select id from organizations where name='Northstar Studio'").query(Long.class).single();
  String hash=encoder.encode("DemoPass123!");
  jdbc.sql("insert into app_users(email,password_hash,name,role,organization_id) values('recruiter@example.test',:hash,'Alex Morgan','RECRUITER',:org)").param("hash",hash).param("org",org).update();
  jdbc.sql("insert into app_users(email,password_hash,name,role,headline,location,skills) values('candidate@example.test',:hash,'Sahil Ali','CANDIDATE','Full Stack Java Developer','India','Java, Spring Boot, React, PostgreSQL')").param("hash",hash).update();
  String[][] jobs={
   {"Senior Product Designer","Design","Bengaluru","Hybrid","₹18–25 LPA","Published","Figma, User Research, UI Design","Shape thoughtful digital products with a collaborative team."},
   {"Full Stack Java Developer","Engineering","Hyderabad","Remote","₹8–15 LPA","Published","Java, Spring Boot, React, PostgreSQL, REST","Build secure Java services, React apps and robust APIs."},
   {"Frontend Engineer","Engineering","Pune","Hybrid","₹12–18 LPA","Published","React, TypeScript, CSS, Git","Deliver accessible interfaces for customers."},
   {"People Operations Manager","People","Mumbai","On-site","₹15–22 LPA","Published","Recruitment, HR, Communication","Support an inclusive and growing team."},
   {"Data Analyst","Data","Bengaluru","Remote","₹9–14 LPA","Draft","SQL, Python, Excel, Analytics","Turn complex data into actionable insights."}};
  long[] ids=new long[jobs.length];
  for(int i=0;i<jobs.length;i++){var j=jobs[i];jdbc.sql("insert into jobs(organization_id,title,department,location,work_type,salary,status,skills,description,created_on) values(:org,:t,:d,:l,:w,:s,:st,:sk,:desc,:date)").param("org",org).param("t",j[0]).param("d",j[1]).param("l",j[2]).param("w",j[3]).param("s",j[4]).param("st",j[5]).param("sk",j[6]).param("desc",j[7]).param("date",LocalDate.now().minusDays(16-i*3)).update();ids[i]=jdbc.sql("select id from jobs where title=:title and organization_id=:org").param("title",j[0]).param("org",org).query(Long.class).single();}
  String[] names={"Priya Sharma","Arjun Mehta","Isabella Chen","Aarav Patel","Maya Singh","Noah Williams","Ishita Rao","Rohan Joshi","Zara Khan","Vihaan Shah","Amelia Davis","Kabir Gupta"};
  String[] stages={"Applied","Shortlisted","Interview","Under Review","Offer","Applied","Shortlisted","Hired","Under Review","Interview","Rejected","Applied"};
  int[] jobIndices={0,1,2,1,0,2,3,1,0,3,2,1};
  int[] scores={85,96,88,82,91,78,89,92,83,87,70,81};
  for(int i=0;i<names.length;i++){
   String email=names[i].toLowerCase(java.util.Locale.ROOT).replace(' ','.')+"@example.test";
   jdbc.sql("insert into app_users(email,password_hash,name,role) values(:email,:hash,:name,'CANDIDATE')").param("email",email).param("hash",hash).param("name",names[i]).update();
   long candidate=jdbc.sql("select id from app_users where email=:email").param("email",email).query(Long.class).single();
   long job=ids[jobIndices[i]];
   jdbc.sql("insert into applications(job_id,candidate_id,stage,score,created_on) values(:job,:candidate,:stage,:score,:date)").param("job",job).param("candidate",candidate).param("stage",stages[i]).param("score",scores[i]).param("date",LocalDate.now().minusDays(11-i)).update();
   if(i==2||i==9){long app=jdbc.sql("select id from applications where job_id=:job and candidate_id=:candidate").param("job",job).param("candidate",candidate).query(Long.class).single();jdbc.sql("insert into interviews(application_id,scheduled_at,interview_type) values(:app,:date,:type)").param("app",app).param("date",LocalDate.now().plusDays(2).atTime(i==2?10:14,30)).param("type",i==2?"Technical interview":"Hiring manager interview").update();}
  }
 }
}
