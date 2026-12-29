package com.hireflow;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:hireflow-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1","app.demo=true"})
@AutoConfigureMockMvc
class ApiIntegrationTest{
 @Autowired MockMvc mvc;
 @Test void boardRequiresAuthentication()throws Exception{mvc.perform(get("/api/board")).andExpect(status().isUnauthorized());}
 @Test void publicJobsExcludeDrafts()throws Exception{mvc.perform(get("/api/jobs")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(4));}
 @Test void candidateCannotPublishJobs()throws Exception{mvc.perform(post("/api/jobs").with(user("candidate@example.test").roles("CANDIDATE")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content("""
 {"title":"Test","department":"Engineering","location":"India","type":"Remote","salary":"","status":"Published","skills":"Java","description":"Test"}
 """)).andExpect(status().isForbidden());}
 @Test void resumeMatchUsesRealSkills()throws Exception{mvc.perform(post("/api/resume/analyze").with(user("candidate@example.test").roles("CANDIDATE")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"jobId\":2,\"resume\":\"Java Spring Boot React PostgreSQL REST\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.score").value(100));}
 @Test void loginRequiresCsrf()throws Exception{mvc.perform(post("/api/login").contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"recruiter@example.test\",\"password\":\"DemoPass123!\"}")).andExpect(status().isForbidden());}
}
