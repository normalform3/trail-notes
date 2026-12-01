package cn.trailguide;
import com.fasterxml.jackson.databind.ObjectMapper;
public class Seed {static Model.Catalog load(){return load("/catalog.json");}static Model.Catalog load(String resource){try(var in=Seed.class.getResourceAsStream(resource)){return new ObjectMapper().readValue(in,Model.Catalog.class);}catch(Exception e){throw new IllegalStateException("初始内容读取失败",e);}}}
