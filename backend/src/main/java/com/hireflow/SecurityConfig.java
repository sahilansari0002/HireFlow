package com.hireflow;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

@org.springframework.context.annotation.Profile("!supabase-auth")
@Configuration
class SecurityConfig {
 @Bean PasswordEncoder passwordEncoder(){return new BCryptPasswordEncoder();}
 @Bean UserDetailsService userDetailsService(JdbcClient jdbc){
  return email -> jdbc.sql("select email,password_hash,role from app_users where email=:email")
   .param("email",email.toLowerCase(java.util.Locale.ROOT))
   .query((rs,n)->User.withUsername(rs.getString("email")).password(rs.getString("password_hash")).roles(rs.getString("role")).build())
   .optional().orElseThrow(()->new UsernameNotFoundException("Invalid credentials"));
 }
 @Bean AuthenticationManager authenticationManager(UserDetailsService users,PasswordEncoder encoder){
  var provider=new DaoAuthenticationProvider(users);
  provider.setPasswordEncoder(encoder);
  return new ProviderManager(provider);
 }
 @Bean SecurityContextRepository securityContextRepository(){return new HttpSessionSecurityContextRepository();}
 @Bean SecurityFilterChain filterChain(HttpSecurity http,SecurityContextRepository repository)throws Exception{
  return http.securityContext(c->c.securityContextRepository(repository))
   .authorizeHttpRequests(a->a
    .requestMatchers("/","/index.html","/assets/**","/favicon.ico","/robots.txt","/sitemap.xml","/404.html","/seo-assets/**","/fresher-jobs.html","/remote-jobs.html","/java-developer-jobs.html","/resume-match.html","/recruitment-software.html","/actuator/health","/error").permitAll()
    .requestMatchers(org.springframework.http.HttpMethod.GET,"/api/csrf","/api/jobs").permitAll()
    .requestMatchers(org.springframework.http.HttpMethod.POST,"/api/login","/api/register").permitAll()
    .anyRequest().authenticated())
   .exceptionHandling(e->e.authenticationEntryPoint((req,res,ex)->res.sendError(401,"Sign in required")))
   .logout(l->l.logoutUrl("/api/logout").logoutSuccessHandler((req,res,auth)->res.setStatus(204)).invalidateHttpSession(true).deleteCookies("JSESSIONID"))
   .build();
 }
}
