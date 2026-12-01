package cn.trailguide;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties="spring.datasource.url=jdbc:h2:mem:concurrent-test")
@AutoConfigureMockMvc
class ConcurrentRecommendationsTest {
    @Autowired MockMvc mvc;
    @Autowired CatalogStore store;
    @Autowired ContentRepository repository;
    @Autowired ObjectMapper mapper;

    @Test void concurrentVisitorsReceiveIndependentResultsWithoutChangingSharedContent() throws Exception {
        var catalog = store.get(); // Warm catalog and database before measuring.
        var before = repository.findById(1L).orElseThrow();
        String payload = before.payload;
        long revision = before.revision;
        var executor = Executors.newFixedThreadPool(8);
        var timings = new ArrayList<Long>();
        long started = System.nanoTime();
        try {
            var jobs = new ArrayList<Callable<Long>>();
            for (int i = 0; i < 64; i++) {
                int visitor = i;
                jobs.add(() -> {
                    var trip = new Model.Trip(visitor % 2 == 0 ? 1 : 3,
                        visitor % 2 == 0 ? "none" : "camp", visitor % 3 == 0 ? 5.0 : 20.0, 25.0,
                        "mountain", "earth", "light", visitor % 4 == 0 ? "light" : "none",
                        visitor % 3 == 0 ? "strong" : "normal", "normal", "normal", visitor % 2 != 0);
                    long start = System.nanoTime();
                    var response = mvc.perform(post("/api/recommendations").contentType("application/json")
                        .content(mapper.writeValueAsBytes(trip)))
                        .andExpect(status().isOk()).andReturn().getResponse();
                    var actual = mapper.readValue(response.getContentAsByteArray(), Model.Result.class);
                    assertThat(actual).isEqualTo(Engine.recommend(catalog, trip));
                    assertThat(actual.items()).extracting(Model.Item::id).doesNotHaveDuplicates();
                    assertThat(response.getHeader("Set-Cookie")).isNull();
                    return System.nanoTime() - start;
                });
            }
            for (var future : executor.invokeAll(jobs)) timings.add(future.get());
        } finally { executor.shutdownNow(); }
        var after = repository.findById(1L).orElseThrow();
        assertThat(after.payload).isEqualTo(payload);
        assertThat(after.revision).isEqualTo(revision);
        Collections.sort(timings);
        System.out.printf(Locale.ROOT,
            "Concurrency probe: requests=64 workers=8 elapsedMs=%.1f p50Ms=%.1f p95Ms=%.1f%n",
            (System.nanoTime() - started) / 1e6, timings.get(31) / 1e6, timings.get(60) / 1e6);
    }

    @Test void publicVisitorsCannotWriteTheSharedCatalog() throws Exception {
        mvc.perform(put("/api/admin/catalog").header("If-Match", "anything")
            .contentType("application/json").content("{}"))
            .andExpect(status().isUnauthorized());
    }
}
