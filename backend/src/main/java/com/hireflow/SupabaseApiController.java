package com.hireflow;

import static org.springframework.http.HttpMethod.*;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@Profile("supabase-auth")
@RequestMapping("/api/shared")
class SupabaseApiController {
 private final SupabaseGateway db;
 SupabaseApiController(SupabaseGateway db){this.db=db;}
 @GetMapping("/profile") JsonNode profile(@AuthenticationPrincipal Jwt user){return db.profile(user);}
 @GetMapping("/board") Map<String,JsonNode> board(@AuthenticationPrincipal Jwt user){
  return Map.of("user",db.profile(user),"jobs",db.get(user,"hf_jobs",Map.of("order","id.desc")),
    "applications",db.get(user,"hf_applications",Map.of("order","id.desc")),
    "interviews",db.get(user,"hf_interviews",Map.of("order","scheduled_at")),
    "saved",db.get(user,"hf_saved_jobs",Map.of("select","job_id")),
    "interviewFeedback",db.get(user,"hf_interview_feedback",Map.of()));
 }
 @GetMapping("/jobs") JsonNode jobs(@AuthenticationPrincipal Jwt user){return db.get(user,"hf_jobs",Map.of("status","eq.Published"));}
 @PostMapping("/jobs") @ResponseStatus(HttpStatus.NO_CONTENT)
 void newJob(@AuthenticationPrincipal Jwt user,@RequestBody JsonNode body){
  var fields=db.fields(body,"title","department","location","type","salary","status","skills","description");
  String company=db.profile(user).path("company").asText("");
  fields.put("company",company.isBlank()?"Independent employer":company);
  db.request(user,POST,"hf_jobs",Map.of(),fields,false);
 }
 @PatchMapping("/jobs/{id}/status") @ResponseStatus(HttpStatus.NO_CONTENT)
 void status(@AuthenticationPrincipal Jwt user,@PathVariable long id,@RequestBody JsonNode body){
  db.one(db.request(user,PATCH,"hf_jobs",Map.of("id","eq."+id),db.fields(body,"status"),true),"Job not found.");
 }
 @PostMapping("/jobs/{id}/apply")
 JsonNode apply(@AuthenticationPrincipal Jwt user,@PathVariable long id,@RequestBody(required=false) JsonNode body){
  var args=db.object().put("p_job",id);
  if(body==null||body.isNull())return db.request(user,POST,"rpc/hf_apply",Map.of(),args,false);
  args.put("p_why",requiredText(body,"whyHire",2000))
    .put("p_experience",requiredText(body,"experienceSummary",2000))
    .put("p_availability",requiredText(body,"availability",30))
    .put("p_salary",body.path("salaryExpectation").asText(""))
    .put("p_portfolio",body.path("portfolioUrl").asText(""));
  return db.request(user,POST,"rpc/hf_apply_with_details",Map.of(),args,false);
 }
 @PatchMapping("/applications/{id}/stage") @ResponseStatus(HttpStatus.NO_CONTENT)
 void move(@AuthenticationPrincipal Jwt user,@PathVariable long id,@RequestBody JsonNode body){
  db.request(user,POST,"rpc/hf_move",Map.of(),db.object().put("p_application",id).put("p_stage",requiredText(body,"stage",30)),false);
 }
 @PostMapping("/interviews") @ResponseStatus(HttpStatus.NO_CONTENT)
 void schedule(@AuthenticationPrincipal Jwt user,@RequestBody JsonNode body){
  db.request(user,POST,"rpc/hf_schedule",Map.of(),db.object().put("p_application",requiredId(body,"applicationId"))
    .put("p_date",requiredText(body,"date",70)).put("p_type",requiredText(body,"type",100)).put("p_link",body.path("link").asText("")),false);
 }
 // V7 details use a fixed RPC and the caller's JWT. The database validates
 // ownership, role, time range, conflicts and all input fields.
 @PostMapping("/interviews/v7") JsonNode scheduleV7(@AuthenticationPrincipal Jwt user,@RequestBody JsonNode body){
  var args=db.object().put("p_application",requiredId(body,"applicationId")).putNull("p_interview");
  args.set("p_details",interviewFields(body));
  return db.request(user,POST,"rpc/hf_save_interview",Map.of(),args,false);
 }
 @PatchMapping("/interviews/{id}/schedule") JsonNode rescheduleV7(@AuthenticationPrincipal Jwt user,@PathVariable long id,@RequestBody JsonNode body){
  var args=db.object().putNull("p_application").put("p_interview",id);
  args.set("p_details",interviewFields(body));
  return db.request(user,POST,"rpc/hf_save_interview",Map.of(),args,false);
 }
 @PatchMapping("/interviews/{id}/status") @ResponseStatus(HttpStatus.NO_CONTENT)
 void interviewStatus(@AuthenticationPrincipal Jwt user,@PathVariable long id,@RequestBody JsonNode body){
  db.request(user,POST,"rpc/hf_interview_status",Map.of(),db.object().put("p_interview",id).put("p_status",requiredText(body,"status",20)),false);
 }
 @PutMapping("/interviews/{id}/feedback") @ResponseStatus(HttpStatus.NO_CONTENT)
 void interviewFeedback(@AuthenticationPrincipal Jwt user,@PathVariable long id,@RequestBody JsonNode body){
  db.request(user,POST,"rpc/hf_save_interview_feedback",Map.of(),db.object().put("p_interview",id).put("p_outcome",requiredText(body,"outcome",30)).put("p_notes",body.path("notes").asText("")),false);
 }
 private JsonNode interviewFields(JsonNode body){
  return db.fields(body,"date","durationMinutes","timezone","roundNumber","type","mode","platform","panel","location","instructions","link");
 }
 @PostMapping("/jobs/{id}/save") @ResponseStatus(HttpStatus.NO_CONTENT)
 void save(@AuthenticationPrincipal Jwt user,@PathVariable long id){
  var filter=Map.of("candidate_id","eq."+user.getSubject(),"job_id","eq."+id);
  var existing=db.get(user,"hf_saved_jobs",filter);
  if(existing.isArray()&&!existing.isEmpty())db.request(user,DELETE,"hf_saved_jobs",filter,null,false);
  else db.request(user,POST,"hf_saved_jobs",Map.of(),db.object().put("job_id",id),false);
 }
 @PutMapping("/profile") @ResponseStatus(HttpStatus.NO_CONTENT)
 void update(@AuthenticationPrincipal Jwt user,@RequestBody JsonNode body){
  db.one(db.request(user,PATCH,"hf_profiles",Map.of("id","eq."+user.getSubject()),
    db.fields(body,"name","headline","location","skills","company","education","experience","certifications","achievements","linkedin_url","github_url","portfolio_url","designation","company_email","company_website","company_about"),true),"Profile not found.");
 }
 @GetMapping("/verification/admin")
 JsonNode verificationAdmin(@AuthenticationPrincipal Jwt user){
  return db.request(user,POST,"rpc/hf_is_verification_admin",Map.of(),db.object(),false);
 }
 @GetMapping("/verification/jobs")
 JsonNode verifiedJobs(@AuthenticationPrincipal Jwt user){
  return db.request(user,POST,"rpc/hf_verified_jobs",Map.of(),db.object(),false);
 }
 @GetMapping("/verification/own")
 JsonNode ownVerification(@AuthenticationPrincipal Jwt user){
  var rows=db.get(user,"hf_recruiter_verifications",Map.of("recruiter_id","eq."+user.getSubject()));
  return rows.isArray()&&!rows.isEmpty()?rows.get(0):com.fasterxml.jackson.databind.node.NullNode.getInstance();
 }
 @GetMapping("/verification/queue")
 JsonNode verificationQueue(@AuthenticationPrincipal Jwt user){
  if(!verificationAdmin(user).asBoolean(false))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Administrator access required.");
  return db.get(user,"hf_recruiter_verifications",Map.of("status","eq.Pending","order","submitted_at.asc","limit","100"));
 }
 @PostMapping("/verification/submit")
 JsonNode submitVerification(@AuthenticationPrincipal Jwt user,@RequestBody JsonNode body){
  return db.request(user,POST,"rpc/hf_submit_verification",Map.of(),db.object().put("p_request",requestUuid(body)),false);
 }
 @PostMapping("/verification/cancel") @ResponseStatus(HttpStatus.NO_CONTENT)
 void cancelVerification(@AuthenticationPrincipal Jwt user,@RequestBody JsonNode body){
  db.request(user,POST,"rpc/hf_cancel_verification",Map.of(),db.object().put("p_request",requestUuid(body)),false);
 }
 @PostMapping("/verification/review") @ResponseStatus(HttpStatus.NO_CONTENT)
 void reviewVerification(@AuthenticationPrincipal Jwt user,@RequestBody JsonNode body){
  db.request(user,POST,"rpc/hf_review_verification",Map.of(),db.object().put("p_request",requestUuid(body))
    .put("p_decision",requiredText(body,"decision",8)).put("p_reason",body.path("reason").asText("")),false);
 }
 private static String requestUuid(JsonNode body){
  try{return java.util.UUID.fromString(requiredText(body,"requestId",36)).toString();}
  catch(IllegalArgumentException e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid verification request.");}
 }
 @PostMapping("/resume/analyze")
 Models.Match analyze(@AuthenticationPrincipal Jwt user,@RequestBody JsonNode body){
  long id=requiredId(body,"jobId");
  var job=db.one(db.get(user,"hf_jobs",Map.of("id","eq."+id,"select","skills")),"Job not found.");
  return RecruitmentService.match(job.path("skills").asText(),requiredText(body,"resume",100000));
 }
 private static long requiredId(JsonNode body,String field){
  if(!body.path(field).isIntegralNumber()||!body.path(field).canConvertToLong()||body.path(field).asLong()<=0)
   throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid "+field);
  return body.path(field).asLong();
 }
 private static String requiredText(JsonNode body,String field,int limit){
  var value=body.path(field);if(!value.isTextual()||value.asText().isBlank()||value.asText().length()>limit)
   throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid "+field);
  return value.asText();
 }
}
