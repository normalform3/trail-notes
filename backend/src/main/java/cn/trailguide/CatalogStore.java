package cn.trailguide;
import jakarta.persistence.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.ObjectMapper;
@Entity class ContentDocument {@Id Long id=1L; @Version Long revision; @Lob @Column(columnDefinition="LONGTEXT") String payload;}
interface ContentRepository extends JpaRepository<ContentDocument,Long>{}
@Service public class CatalogStore {
 private final ContentRepository repository;private final ObjectMapper mapper;
 CatalogStore(ContentRepository r,ObjectMapper m){repository=r;mapper=m;}
 @Transactional public synchronized Model.Catalog get(){var row=repository.findById(1L);if(row.isEmpty()){var c=Seed.load();save(c,null);return c;}try{return mapper.readValue(row.get().payload,Model.Catalog.class);}catch(Exception e){throw new IllegalStateException("内容读取失败",e);}}
 @Transactional public synchronized Model.Catalog save(Model.Catalog c,String expected){Engine.validate(c);var row=repository.findById(1L).orElseGet(ContentDocument::new);try{if(expected!=null){var old=mapper.readValue(row.payload,Model.Catalog.class);if(!old.version().equals(expected))throw new IllegalArgumentException("内容已被更新，请重新加载后编辑");if(c.version().equals(expected))throw new IllegalArgumentException("发布时请更新版本号");}row.payload=mapper.writeValueAsString(c);repository.saveAndFlush(row);return c;}catch(IllegalArgumentException e){throw e;}catch(Exception e){throw new IllegalStateException("内容保存失败",e);}}
}
