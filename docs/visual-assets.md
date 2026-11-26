# 素描视觉资产

人物：frontend/public/images/hiker-sketch.png；1024×1536，透明 PNG。
使用内置 imagegen 生成，未使用外部人物或品牌素材。

提示词：full-body young adult human hiker, realistic adult anatomical proportions, natural approachable face, relaxed standing three-quarter front view, hands visible, hiking cap, jacket, trousers, boots and backpack. Minimal refined graphite pencil sketch, fine gray contours, sparse hatching, monochrome, transparent background, no scenery, text or labels.

装备图标：frontend/src/gearIcons.ts，22 个独立路径，以 64×64 画布和统一线宽绘制 SVG。GearIcon 组件装饰性显示，名称仍由旁边的文本提供。新增类型使用后备图标。

角色定位采用固定宽高比，图像与交互层共同缩放。更换人物时需重新校准热点，图片不能与交互层独立裁切。
