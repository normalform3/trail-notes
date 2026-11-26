package cn.trailguide;
import com.fasterxml.jackson.databind.ObjectMapper;
public class Seed {static Model.Catalog load(){try(var in=Seed.class.getResourceAsStream("/catalog.json")){return new ObjectMapper().readValue(in,Model.Catalog.class);}catch(Exception e){throw new IllegalStateException("初始内容读取失败",e);}}}
