package cn.trailguide;
import org.springframework.context.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.*;import jakarta.servlet.http.*;import java.io.IOException;import java.nio.charset.StandardCharsets;import java.security.MessageDigest;
@Configuration
@org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication(type=org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication.Type.SERVLET)
class Security {
 @Bean SecurityFilterChain chain(HttpSecurity http,@Value("${trail.admin-token}") String token)throws Exception{
 return http.csrf(c->c.disable()).sessionManagement(s->s.sessionCreationPolicy(org.springframework.security.config.http.SessionCreationPolicy.STATELESS)).authorizeHttpRequests(a->a.anyRequest().permitAll()).addFilterBefore(new OncePerRequestFilter(){protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)throws ServletException,IOException{if(req.getRequestURI().contains("%")){res.sendError(400);return;}if(req.getRequestURI().startsWith("/api/admin")){String actual=req.getHeader("Authorization");if(token.length()<32||actual==null||!MessageDigest.isEqual(("Bearer "+token).getBytes(StandardCharsets.UTF_8),actual.getBytes(StandardCharsets.UTF_8))){res.setStatus(401);res.setContentType("application/json;charset=UTF-8");res.getWriter().write("{\"message\":\"管理员凭据无效或后台未启用\"}");return;}}chain.doFilter(req,res);}},UsernamePasswordAuthenticationFilter.class).build();}
}
