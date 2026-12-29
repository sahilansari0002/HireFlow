package com.hireflow;
import java.time.*;
import java.util.*;
import jakarta.validation.constraints.*;
class Models {
 record Account(long id,String email,String name,String role,Long organizationId,String headline,String location,String skills){}
 record Job(long id,String title,String department,String location,String type,String salary,String status,String skills,String description,LocalDate date,String company){}
 record Application(long id,String candidate,String email,long jobId,String stage,Integer score,LocalDate date){}
 record Interview(long id,long applicationId,String candidate,long jobId,LocalDateTime date,String type,String link,String status){}
 record Board(Account user,List<Job> jobs,List<Application> applications,List<Interview> interviews,List<Long> saved){}
 record Login(@NotBlank @Email @Size(max=254) String email,@NotBlank @Size(max=72) String password){}
 record Register(@NotBlank @Size(max=120) String name,@NotBlank @Email @Size(max=254) String email,@NotBlank @Size(min=8,max=72) String password){}
 record NewJob(@NotBlank @Size(max=160) String title,@NotBlank @Size(max=120) String department,@NotBlank @Size(max=120) String location,@Pattern(regexp="Remote|Hybrid|On-site") @NotBlank String type,@Size(max=100) String salary,@NotBlank @Pattern(regexp="Draft|Published") String status,@NotBlank @Size(max=1200) String skills,@NotBlank @Size(max=6000) String description){}
 record JobStatus(@NotBlank @Pattern(regexp="Draft|Published|Closed") String status){}
 record Stage(@NotBlank @Size(max=30) String stage){}
 record NewInterview(@Positive long applicationId,@NotNull LocalDateTime date,@NotBlank @Size(max=100) String type,@Size(max=1000) String link){}
 record Profile(@NotBlank @Size(max=120) String name,@Size(max=160) String headline,@Size(max=120) String location,@Size(max=1200) String skills){}
 record Resume(@Positive long jobId,@NotBlank @Size(min=8,max=50000) String resume){}
 record Match(int score,List<String> matched,List<String> missing){}
}
