package com.hireflow;
import static com.hireflow.Models.*;
import static com.hireflow.RecruitmentService.error;
import java.security.Principal;
import java.util.*;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@org.springframework.context.annotation.Profile("!supabase-auth")
@RestController
@RequestMapping("/api")
class ApiController {
 private final RecruitmentService service;private final JdbcClient jdbc;private final PasswordEncoder encoder;private final AuthenticationManager manager;private final SecurityContextRepository contexts;
 ApiController(RecruitmentService service,JdbcClient jdbc,PasswordEncoder encoder,AuthenticationManager manager,SecurityContextRepository contexts){this.service=service;this.jdbc=jdbc;this.encoder=encoder;this.manager=manager;this.contexts=contexts;}
 Account user(Principal p){if(p==null)throw error(HttpStatus.UNAUTHORIZED,"Sign in required");return service.account(p.getName());}
 @GetMapping("/csrf") Map<String,String> csrf(CsrfToken token){return Map.of("token",token.getToken());}
 @GetMapping("/me") Account me(Principal p){return user(p);}
 @PostMapping("/login") Account login(@Valid @RequestBody Login f,HttpServletRequest req,HttpServletResponse res){
  try{
   var auth=manager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(f.email().strip().toLowerCase(Locale.ROOT),f.password()));
   req.getSession(true);req.changeSessionId();
   var ctx=SecurityContextHolder.createEmptyContext();ctx.setAuthentication(auth);SecurityContextHolder.setContext(ctx);contexts.saveContext(ctx,req,res);
   return service.account(auth.getName());
  }catch(org.springframework.security.core.AuthenticationException e){throw error(HttpStatus.UNAUTHORIZED,"Invalid email or password");}
 }
 @PostMapping("/register") Account register(@Valid @RequestBody Register f,HttpServletRequest req,HttpServletResponse res){
  String email=f.email().strip().toLowerCase(Locale.ROOT);
  try{jdbc.sql("insert into app_users(email,password_hash,name,role) values(:email,:password,:name,'CANDIDATE')").param("email",email).param("password",encoder.encode(f.password())).param("name",f.name().strip()).update();}
  catch(DuplicateKeyException e){throw error(HttpStatus.CONFLICT,"Email already registered");}
  return login(new Login(email,f.password()),req,res);
 }
 @GetMapping("/board") Board board(Principal p){return service.board(user(p));}
 @GetMapping("/jobs") List<Job> publicJobs(){return service.publicJobs();}
 @PostMapping("/jobs") @ResponseStatus(HttpStatus.NO_CONTENT) void createJob(Principal p,@Valid @RequestBody NewJob f){service.createJob(user(p),f);}
 @PatchMapping("/jobs/{id}/status") @ResponseStatus(HttpStatus.NO_CONTENT) void status(Principal p,@PathVariable long id,@Valid @RequestBody JobStatus f){service.jobStatus(user(p),id,f.status());}
 @PostMapping("/jobs/{id}/apply") @ResponseStatus(HttpStatus.NO_CONTENT) void apply(Principal p,@PathVariable long id){service.apply(user(p),id);}
 @PatchMapping("/applications/{id}/stage") @ResponseStatus(HttpStatus.NO_CONTENT) void move(Principal p,@PathVariable long id,@Valid @RequestBody Stage f){service.move(user(p),id,f.stage());}
 @PostMapping("/interviews") @ResponseStatus(HttpStatus.NO_CONTENT) void schedule(Principal p,@Valid @RequestBody NewInterview f){service.schedule(user(p),f);}
 @PostMapping("/jobs/{id}/save") @ResponseStatus(HttpStatus.NO_CONTENT) void save(Principal p,@PathVariable long id){service.saveJob(user(p),id);}
 @PutMapping("/profile") @ResponseStatus(HttpStatus.NO_CONTENT) void profile(Principal p,@Valid @RequestBody Profile f){service.profile(user(p),f);}
 @PostMapping("/resume/analyze") Match analyze(Principal p,@Valid @RequestBody Resume f){return service.analyze(user(p),f);}
}
