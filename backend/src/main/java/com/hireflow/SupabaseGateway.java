package com.hireflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.client.*;
import org.springframework.web.server.ResponseStatusException;

/** Backend gateway preserving the caller's Supabase RLS and RPC authorization.
 * It never uses a privileged database credential or accepts arbitrary upstream URLs. */
@Component
@Profile("supabase-auth")
class SupabaseGateway {
 private final RestClient upstream;
 private final ObjectMapper mapper;
 SupabaseGateway(RestClient.Builder builder,ObjectMapper mapper,
    @Value("${app.supabase.url}") String url,@Value("${app.supabase.publishable-key}") String key) {
  if(!url.matches("https://[a-z0-9-]+\\.supabase\\.co/?") || !key.startsWith("sb_publishable_"))
    throw new IllegalArgumentException("Use your HTTPS Supabase project and public publishable key.");
  var httpClient=java.net.http.HttpClient.newBuilder().connectTimeout(java.time.Duration.ofSeconds(5)).build();
  var factory=new org.springframework.http.client.JdkClientHttpRequestFactory(httpClient);
  factory.setReadTimeout(java.time.Duration.ofSeconds(10));
  upstream=builder.baseUrl(url.replaceAll("/+$","")+"/rest/v1")
    .requestFactory(factory).defaultHeader("apikey",key).build();
  this.mapper=mapper;
 }
 JsonNode request(Jwt user,HttpMethod method,String resource,Map<String,String> filters,JsonNode body,boolean representation){
  try{
   var req=upstream.method(method).uri(b->{
     b.path("/"+resource);filters.forEach(b::queryParam);return b.build();
   }).headers(h->{h.setBearerAuth(user.getTokenValue());h.setAccept(java.util.List.of(MediaType.APPLICATION_JSON));if(representation)h.set("Prefer","return=representation");});
   if(body!=null)req.contentType(MediaType.APPLICATION_JSON).body(body);
   JsonNode result=req.retrieve().body(JsonNode.class);
   return result==null?mapper.getNodeFactory().nullNode():result;
  }catch(RestClientResponseException e){
   String detail="Supabase rejected this request.";
   try{var parsed=mapper.readTree(e.getResponseBodyAsString());if(parsed.hasNonNull("message"))detail=parsed.get("message").asText();}catch(Exception ignored){}
   if(e.getStatusCode().is4xxClientError())throw new ResponseStatusException(e.getStatusCode(),detail);
   throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Supabase is unavailable.");
  }catch(ResourceAccessException e){throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Supabase is unavailable.");}
 }
 JsonNode get(Jwt user,String table,Map<String,String> filters){return request(user,HttpMethod.GET,table,filters,null,false);}
 JsonNode one(JsonNode rows,String message){
  if(!rows.isArray()||rows.size()!=1)throw new ResponseStatusException(HttpStatus.NOT_FOUND,message);
  return rows.get(0);
 }
 JsonNode profile(Jwt user){return one(get(user,"hf_profiles",Map.of("id","eq."+user.getSubject(),"select","*")),"Profile not found");}
 ObjectNode fields(JsonNode input,String... allowed){
  var out=mapper.createObjectNode();for(String k:allowed)if(input.hasNonNull(k))out.set(k,input.get(k));return out;
 }
 ObjectNode object(){return mapper.createObjectNode();}
}
