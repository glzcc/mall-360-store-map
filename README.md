# Mall 360 Store Map

Vue 3 商场 360 度 3D 楼层地图组件，支持 1-5 楼叠层查看、单层查看、商铺编辑、自定义绘制店铺区域、图标和名称修改。

![Mall 360 Store Map preview](./docs/assets/mall-360-store-map-preview.png)

## 功能

- 1-5 楼 3D 叠层展示
- 支持鼠标拖拽 360 旋转、滚轮缩放
- 支持查看全部楼层或单独查看某一层
- 支持按分类筛选店铺
- 支持点击店铺后编辑名称、分类、图标、介绍
- 支持绘制模式，在楼板上拖拽创建自定义店铺区域
- 支持删除店铺、清空当前楼层、恢复示例数据
- 支持保存到浏览器本地存储

## 安装

```bash
npm install mall-360-store-map
```

组件依赖 Vue 3 和 Three.js。如果你的项目还没有安装：

```bash
npm install vue three
```

## 使用

```vue
<template>
  <Mall360StoreMap />
</template>

<script setup lang="ts">
import Mall360StoreMap from 'mall-360-store-map';
import 'mall-360-store-map/style.css';
</script>
```

## 本地开发

```bash
npm install
npm run dev
```

打开终端显示的本地地址即可预览 demo。

## 发布前检查

```bash
npm run typecheck
npm run build
```

`npm run build` 会生成可发布文件到 `dist`：

- `mall-360-store-map.es.js`
- `mall-360-store-map.umd.js`
- `style.css`
- 类型声明文件

## 发布到 npm

首次发布前确认包名、版本号和 npm 登录状态：

```bash
npm login
npm run build
npm publish --access public
```

后续更新时先升级版本：

```bash
npm version patch
npm publish --access public
```

## 目录

```text
src/components/Mall360StoreMap.vue  组件源码
src/index.ts                        npm 包入口
src/App.vue                         本地 demo 入口
src/styles.css                      组件样式
docs/assets                         README 图片资源
```
