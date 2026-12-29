package com.hireflow;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class RecruitmentServiceTest{
 @Test void transitionsCannotSkipRequiredStages(){assertTrue(RecruitmentService.allowed("Applied","Under Review"));assertFalse(RecruitmentService.allowed("Applied","Offer"));assertFalse(RecruitmentService.allowed("Hired","Applied"));assertTrue(RecruitmentService.allowed("Interview","Rejected"));}
 @Test void scoreIsExplainable(){var result=RecruitmentService.match("Java, Spring Boot, React","Java and React");assertEquals(67,result.score());assertEquals(java.util.List.of("Java","React"),result.matched());assertEquals(java.util.List.of("Spring Boot"),result.missing());}
}
