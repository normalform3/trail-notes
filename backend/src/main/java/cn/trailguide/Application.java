package cn.trailguide;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
@SpringBootApplication(exclude=org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration.class)
public class Application {
 public static void main(String[] args) {
  var application = new SpringApplication(Application.class);
  boolean maintenance = java.util.Arrays.stream(args).anyMatch(arg -> arg.equals("--trail.content-command") || arg.startsWith("--trail.content-command="));
  if (maintenance) {
   application.setWebApplicationType(org.springframework.boot.WebApplicationType.NONE);
   application.setAdditionalProfiles("content-command");
   try (var context = application.run(args)) { /* Exit after the explicit command, releasing DB locks. */ }
  } else {
   application.run(args);
  }
 }
}
