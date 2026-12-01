package cn.trailguide;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import java.util.*;
@RestController @RequestMapping("/api") class Api {
 private final CatalogStore store;Api(CatalogStore s){store=s;}
 @GetMapping("/catalog") Model.Catalog catalog(){var c=store.get();return new Model.Catalog(c.version(),c.minTemp(),c.maxTemp(),c.coolBelow(),c.articles().stream().filter(Model.Article::published).map(a->a.publicView(c.articles().stream().filter(Model.Article::published).map(Model.Article::id).collect(java.util.stream.Collectors.toSet()))).toList(),List.of());}
 @GetMapping("/options") Map<String,Set<String>> options(){return Engine.OPTIONS;}
 @PostMapping("/recommendations") Model.Result recommend(@RequestBody Model.Trip t){return Engine.recommend(store.get(),t);}
 @GetMapping("/admin/catalog") Model.Catalog admin(){return store.get();}
 @PutMapping("/admin/catalog") Model.Catalog update(@RequestHeader("If-Match") String expected,@RequestBody Model.Catalog c){return store.save(c,expected);}
 @ExceptionHandler(IllegalArgumentException.class) ResponseEntity<Map<String,String>> bad(IllegalArgumentException e){return ResponseEntity.badRequest().body(Map.of("message",e.getMessage()));}
}
