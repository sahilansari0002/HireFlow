package com.hireflow;

import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@Profile("supabase-auth")
class SupabaseSecurityConfig {
 @Bean
 JwtDecoder supabaseJwtDecoder(@Value("${app.supabase.url}") String url,
                               @Value("${app.supabase.jwks-url}") String jwks) {
  String base=url.replaceAll("/+$","");
  if(!base.matches("https://[a-z0-9-]+\\.supabase\\.co") ||
     !jwks.equals(base+"/auth/v1/.well-known/jwks.json"))
    throw new IllegalArgumentException("Supabase issuer and JWKS must target the same HTTPS project.");
  NimbusJwtDecoder decoder=NimbusJwtDecoder.withJwkSetUri(jwks)
    .jwsAlgorithms(algorithms->{algorithms.add(SignatureAlgorithm.ES256);algorithms.add(SignatureAlgorithm.RS256);})
    .build();
  decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
    JwtValidators.createDefaultWithIssuer(base+"/auth/v1"), SupabaseSecurityConfig::validateUser));
  return decoder;
 }
 static OAuth2TokenValidatorResult validateUser(Jwt jwt){
  try{
   UUID.fromString(jwt.getSubject());
   if(jwt.getExpiresAt()!=null && jwt.getAudience()!=null && jwt.getAudience().contains("authenticated")
     && "authenticated".equals(jwt.getClaimAsString("role"))
     && !Boolean.TRUE.equals(jwt.getClaims().get("is_anonymous")))
     return OAuth2TokenValidatorResult.success();
  }catch(RuntimeException ignored){}
  return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token","Authenticated Supabase user token required",null));
 }
 @Bean SecurityFilterChain supabaseFilterChain(HttpSecurity http)throws Exception{
  return http
    // This chain only accepts explicit bearer tokens, never cookies.
    .csrf(csrf->csrf.disable())
    .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
    .authorizeHttpRequests(a->a
      .requestMatchers("/","/index.html","/assets/**","/favicon.ico","/robots.txt","/sitemap.xml","/404.html","/seo-assets/**","/fresher-jobs.html","/remote-jobs.html","/java-developer-jobs.html","/resume-match.html","/recruitment-software.html","/error","/actuator/health").permitAll()
      .requestMatchers("/api/shared/**").authenticated().anyRequest().denyAll())
    .oauth2ResourceServer(o->o.jwt(Customizer.withDefaults()))
    .build();
 }
}
