package com.hireflow;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import static org.junit.jupiter.api.Assertions.*;

class SupabaseSecurityTest {
 private Jwt token(String subject,String role,List<String> audience,boolean anonymous){
  return Jwt.withTokenValue("local-test-token")
   .header("alg","ES256").subject(subject).issuedAt(Instant.now())
   .expiresAt(Instant.now().plusSeconds(600))
   .claim("role",role).claim("aud",audience).claim("is_anonymous",anonymous).build();
 }
 @Test void authenticatedUserClaimsRequired(){
  String id="00000000-0000-0000-0000-000000000001";
  assertFalse(SupabaseSecurityConfig.validateUser(token(id,"authenticated",List.of("authenticated"),false)).hasErrors());
  assertTrue(SupabaseSecurityConfig.validateUser(token(id,"service_role",List.of("authenticated"),false)).hasErrors());
  assertTrue(SupabaseSecurityConfig.validateUser(token(id,"authenticated",List.of("anon"),false)).hasErrors());
  assertTrue(SupabaseSecurityConfig.validateUser(token("not-a-uuid","authenticated",List.of("authenticated"),false)).hasErrors());
  assertTrue(SupabaseSecurityConfig.validateUser(token(id,"authenticated",List.of("authenticated"),true)).hasErrors());
 }
}
