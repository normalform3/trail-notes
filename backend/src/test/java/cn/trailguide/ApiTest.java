package cn.trailguide;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:test","trail.admin-token=01234567890123456789012345678901"}) @AutoConfigureMockMvc
class ApiTest {
 @Autowired MockMvc mvc;
 @Test void encodedAdminPathRejected()throws Exception{mvc.perform(get(java.net.URI.create("/api/%61dmin/catalog"))).andExpect(status().is4xxClientError());}
 @Test void adminDeniedWithoutToken()throws Exception{mvc.perform(get("/api/admin/catalog")).andExpect(status().isUnauthorized());}
 @Test void publicCatalogHidesRules()throws Exception{mvc.perform(get("/api/catalog")).andExpect(status().isOk()).andExpect(jsonPath("$.rules").isEmpty());}
 @Test void adminAcceptsBearer()throws Exception{mvc.perform(get("/api/admin/catalog").header("Authorization","Bearer 01234567890123456789012345678901")).andExpect(status().isOk()).andExpect(jsonPath("$.rules").isNotEmpty());}
 @Test void missingConditionsRejected()throws Exception{mvc.perform(post("/api/recommendations").contentType("application/json").content("{}")).andExpect(status().isBadRequest());}
}
