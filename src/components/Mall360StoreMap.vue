<template>
  <main class="shell">
    <aside class="rail">
      <div class="brand">
        <span class="brand__mark">M</span>
        <div>
          <p>商场导览</p>
          <strong>360 楼层地图</strong>
        </div>
      </div>

      <section class="panel">
        <h2>楼层</h2>
        <div class="floor-grid">
          <button
            v-for="option in floorOptions"
            :key="option.value"
            class="floor-button"
            :class="{ 'floor-button--active': activeFloor === option.value }"
            type="button"
            @click="activeFloor = option.value"
          >
            <component :is="option.value === 'all' ? Layers3 : Building2" :size="18" />
            <span>{{ option.label }}</span>
          </button>
        </div>
      </section>

      <section class="panel">
        <h2>分类</h2>
        <div class="category-list">
          <button
            v-for="category in categories"
            :key="category.name"
            class="category-pill"
            :class="{ 'category-pill--muted': activeCategory !== '全部' && activeCategory !== category.name }"
            type="button"
            @click="activeCategory = activeCategory === category.name ? '全部' : category.name"
          >
            <span :style="{ background: category.color }"></span>
            {{ category.name }}
          </button>
        </div>
      </section>

      <section class="panel">
        <h2>绘制商场</h2>
        <div class="mode-switch">
          <button
            class="mode-button"
            :class="{ 'mode-button--active': toolMode === 'view' }"
            type="button"
            @click="setToolMode('view')"
          >
            <MousePointer2 :size="17" />
            浏览
          </button>
          <button
            class="mode-button"
            :class="{ 'mode-button--active': toolMode === 'draw' }"
            type="button"
            @click="setToolMode('draw')"
          >
            <PencilRuler :size="17" />
            绘制
          </button>
        </div>

        <label class="compact-field">
          <span>绘制楼层</span>
          <select v-model.number="drawFloor" @change="focusDrawFloor">
            <option v-for="floor in [1, 2, 3, 4, 5]" :key="floor" :value="floor">
              {{ floor }}F
            </option>
          </select>
        </label>

        <div class="draw-actions">
          <button class="mini-button" type="button" @click="clearCurrentFloor">
            <Trash2 :size="15" />
            清空本层
          </button>
          <button class="mini-button" type="button" @click="resetDemo">
            <RefreshCcw :size="15" />
            恢复示例
          </button>
        </div>
      </section>

      <section class="panel stats">
        <h2>当前视图</h2>
        <div>
          <strong>{{ visibleShops.length }}</strong>
          <span>家店铺</span>
        </div>
      </section>
    </aside>

    <section class="stage-wrap">
      <header class="topbar">
        <div>
          <p>{{ activeFloor === 'all' ? '全楼叠层模式' : `${activeFloor}F 单层模式` }}</p>
          <h1>{{ selectedShop ? selectedShop.name : '拖拽旋转查看 1-5 楼商铺位置' }}</h1>
        </div>
        <div class="topbar__actions">
          <button class="icon-button" type="button" title="复位视角" @click="resetCamera">
            <RotateCcw :size="19" />
          </button>
          <button class="icon-button" type="button" title="保存修改" @click="saveShops">
            <Save :size="19" />
          </button>
          <button class="ghost-button" type="button" @click="activeFloor = 'all'">全部楼层</button>
        </div>
      </header>

      <div ref="canvasHost" class="stage" :class="{ 'stage--drawing': toolMode === 'draw' }" />

      <div class="hint-bar">
        <span>{{ toolMode === 'draw' ? '按住楼板拖拽绘制店铺' : '拖拽旋转' }}</span>
        <span>{{ toolMode === 'draw' ? `${drawFloor}F 正在绘制` : '滚轮缩放' }}</span>
        <span>{{ toolMode === 'draw' ? '松开后自动生成店铺' : '点击店铺编辑' }}</span>
      </div>
    </section>

    <aside class="editor">
      <section class="panel panel--editor">
        <h2>店铺编辑</h2>
        <p v-if="!selectedShop" class="empty">选择地图上的店铺后，可修改名称、图标和分类；也可以切到绘制模式创建新店铺。</p>

        <template v-else>
          <div class="selected-card">
            <span :style="{ background: selectedCategory?.color }">
              <component :is="iconMap[selectedShop.icon]" :size="24" />
            </span>
            <div>
              <strong>{{ selectedShop.name }}</strong>
              <p>{{ selectedShop.floor }}F · {{ selectedShop.category }}</p>
            </div>
          </div>

          <label class="field">
            <span>店铺名称</span>
            <input v-model="draft.name" type="text" @input="applyDraft" />
          </label>

          <label class="field">
            <span>分类</span>
            <select v-model="draft.category" @change="applyDraft">
              <option v-for="category in editableCategories" :key="category" :value="category">
                {{ category }}
              </option>
            </select>
          </label>

          <div class="field">
            <span>图标</span>
            <div class="icon-grid">
              <button
                v-for="icon in icons"
                :key="icon.key"
                class="icon-choice"
                :class="{ 'icon-choice--active': draft.icon === icon.key }"
                type="button"
                :title="icon.label"
                @click="setIcon(icon.key)"
              >
                <component :is="icon.component" :size="20" />
              </button>
            </div>
          </div>

          <label class="field">
            <span>介绍</span>
            <textarea v-model="draft.description" rows="4" @input="applyDraft" />
          </label>

          <button class="danger-button" type="button" @click="deleteSelectedShop">
            <Trash2 :size="16" />
            删除这个店铺
          </button>
        </template>
      </section>

      <section class="panel shop-list">
        <h2>店铺列表</h2>
        <button
          v-for="shop in visibleShops"
          :key="shop.id"
          class="shop-row"
          :class="{ 'shop-row--active': selectedShop?.id === shop.id }"
          type="button"
          @click="selectShop(shop.id)"
        >
          <span :style="{ background: categoryColor(shop.category) }">
            <component :is="iconMap[shop.icon]" :size="16" />
          </span>
          <div>
            <strong>{{ shop.name }}</strong>
            <small>{{ shop.floor }}F · {{ shop.category }}</small>
          </div>
        </button>
      </section>
    </aside>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Armchair,
  Building2,
  Coffee,
  Gamepad2,
  Layers3,
  MousePointer2,
  MonitorSmartphone,
  PencilRuler,
  Popcorn,
  RefreshCcw,
  RotateCcw,
  Save,
  Shirt,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Utensils,
  Watch
} from '@lucide/vue';
import type { Component } from 'vue';

type FloorSelection = 'all' | 1 | 2 | 3 | 4 | 5;
type ShopIcon = 'coffee' | 'shirt' | 'phone' | 'food' | 'cinema' | 'game' | 'beauty' | 'home' | 'bag' | 'watch';
type ToolMode = 'view' | 'draw';

interface Shop {
  id: string;
  floor: 1 | 2 | 3 | 4 | 5;
  name: string;
  icon: ShopIcon;
  category: string;
  description: string;
  x: number;
  z: number;
  width: number;
  depth: number;
}

const floorOptions: { value: FloorSelection; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 1, label: '1F' },
  { value: 2, label: '2F' },
  { value: 3, label: '3F' },
  { value: 4, label: '4F' },
  { value: 5, label: '5F' }
];

const categories = [
  { name: '全部', color: '#253241' },
  { name: '餐饮', color: '#e2574c' },
  { name: '服饰', color: '#2d72d9' },
  { name: '数码', color: '#12a594' },
  { name: '娱乐', color: '#8b5cf6' },
  { name: '生活', color: '#d9902d' },
  { name: '精品', color: '#cf3f74' }
];

const icons: { key: ShopIcon; label: string; component: Component }[] = [
  { key: 'coffee', label: '咖啡', component: Coffee },
  { key: 'shirt', label: '服装', component: Shirt },
  { key: 'phone', label: '数码', component: MonitorSmartphone },
  { key: 'food', label: '餐饮', component: Utensils },
  { key: 'cinema', label: '影院', component: Popcorn },
  { key: 'game', label: '娱乐', component: Gamepad2 },
  { key: 'beauty', label: '美妆', component: Sparkles },
  { key: 'home', label: '家居', component: Armchair },
  { key: 'bag', label: '购物', component: ShoppingBag },
  { key: 'watch', label: '精品', component: Watch }
];

const iconMap = Object.fromEntries(icons.map(icon => [icon.key, icon.component])) as Record<ShopIcon, Component>;
const editableCategories = categories.filter(category => category.name !== '全部').map(category => category.name);

const defaultShops: Shop[] = ([
  { id: 'f1-01', floor: 1, name: '星河咖啡', icon: 'coffee', category: '餐饮', description: '精品咖啡、烘焙与轻食。', x: -36, z: -22, width: 22, depth: 18 },
  { id: 'f1-02', floor: 1, name: '城市超集', icon: 'bag', category: '生活', description: '日用精选与进口零食。', x: -8, z: -24, width: 28, depth: 18 },
  { id: 'f1-03', floor: 1, name: '悦味小馆', icon: 'food', category: '餐饮', description: '家庭简餐与地方风味。', x: 26, z: -21, width: 24, depth: 20 },
  { id: 'f1-04', floor: 1, name: '美研社', icon: 'beauty', category: '精品', description: '彩妆、香氛与护肤体验。', x: -32, z: 18, width: 24, depth: 20 },
  { id: 'f1-05', floor: 1, name: '潮流集合', icon: 'shirt', category: '服饰', description: '年轻潮牌与配饰。', x: 12, z: 20, width: 34, depth: 18 },
  { id: 'f2-01', floor: 2, name: '云端男装', icon: 'shirt', category: '服饰', description: '通勤与休闲男装。', x: -32, z: -20, width: 25, depth: 18 },
  { id: 'f2-02', floor: 2, name: '初见女装', icon: 'shirt', category: '服饰', description: '都市女装与搭配顾问。', x: -2, z: -22, width: 26, depth: 19 },
  { id: 'f2-03', floor: 2, name: '拾光饰品', icon: 'watch', category: '精品', description: '首饰、腕表与礼品。', x: 28, z: -19, width: 22, depth: 18 },
  { id: 'f2-04', floor: 2, name: '鞋履工坊', icon: 'shopping-bag' as ShopIcon, category: '服饰', description: '运动鞋与皮鞋护理。', x: -20, z: 20, width: 27, depth: 18 },
  { id: 'f2-05', floor: 2, name: '生活织物', icon: 'home', category: '生活', description: '床品、香薰和软装。', x: 18, z: 19, width: 30, depth: 19 },
  { id: 'f3-01', floor: 3, name: '智选数码', icon: 'phone', category: '数码', description: '手机、电脑与智能穿戴。', x: -34, z: -18, width: 28, depth: 20 },
  { id: 'f3-02', floor: 3, name: '玩家基地', icon: 'game', category: '娱乐', description: '主机游戏、电竞外设。', x: 0, z: -21, width: 28, depth: 18 },
  { id: 'f3-03', floor: 3, name: '影像馆', icon: 'phone', category: '数码', description: '摄影器材与打印服务。', x: 30, z: -18, width: 23, depth: 20 },
  { id: 'f3-04', floor: 3, name: '轻食实验室', icon: 'food', category: '餐饮', description: '沙拉、果昔与能量餐。', x: -22, z: 19, width: 25, depth: 18 },
  { id: 'f3-05', floor: 3, name: '儿童探索屋', icon: 'game', category: '娱乐', description: '亲子活动与益智玩具。', x: 20, z: 20, width: 32, depth: 18 },
  { id: 'f4-01', floor: 4, name: '星幕影院', icon: 'cinema', category: '娱乐', description: '多厅影院与会员休息区。', x: -28, z: -20, width: 36, depth: 20 },
  { id: 'f4-02', floor: 4, name: '火锅里', icon: 'food', category: '餐饮', description: '家庭聚餐火锅。', x: 18, z: -21, width: 30, depth: 19 },
  { id: 'f4-03', floor: 4, name: '茶语时间', icon: 'coffee', category: '餐饮', description: '茶饮与甜点。', x: -30, z: 20, width: 25, depth: 18 },
  { id: 'f4-04', floor: 4, name: '密室剧场', icon: 'game', category: '娱乐', description: '沉浸式解谜体验。', x: 10, z: 20, width: 34, depth: 18 },
  { id: 'f5-01', floor: 5, name: '天空健身', icon: 'game', category: '生活', description: '力量训练、操课和私教。', x: -30, z: -20, width: 34, depth: 20 },
  { id: 'f5-02', floor: 5, name: '云顶餐厅', icon: 'food', category: '餐饮', description: '景观餐厅与商务包间。', x: 16, z: -20, width: 32, depth: 20 },
  { id: 'f5-03', floor: 5, name: '屋顶花房', icon: 'coffee', category: '生活', description: '花艺、咖啡与露台休闲。', x: -20, z: 20, width: 30, depth: 18 },
  { id: 'f5-04', floor: 5, name: '会员中心', icon: 'store', category: '精品', description: '会员服务与礼宾接待。', x: 22, z: 20, width: 26, depth: 18 }
] satisfies Array<Omit<Shop, 'icon'> & { icon: string }>).map(shop => ({ ...shop, icon: normalizeIcon(shop.icon) }));

const canvasHost = ref<HTMLDivElement | null>(null);
const activeFloor = ref<FloorSelection>('all');
const activeCategory = ref('全部');
const toolMode = ref<ToolMode>('view');
const drawFloor = ref<1 | 2 | 3 | 4 | 5>(1);
const selectedId = ref<string | null>(null);
const shops = ref<Shop[]>(loadShops());
const draft = reactive({ name: '', category: '餐饮', icon: 'coffee' as ShopIcon, description: '' });

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let controls: OrbitControls | null = null;
let animationFrame = 0;
let raycaster: THREE.Raycaster | null = null;
let pointer: THREE.Vector2 | null = null;
let drawingStart: { floor: Shop['floor']; x: number; z: number } | null = null;
let drawingPreview: THREE.Mesh | null = null;
const shopMeshes = new Map<string, THREE.Group>();
const floorMeshes = new Map<number, THREE.Mesh>();

const visibleShops = computed(() => shops.value.filter(shop => {
  const floorMatches = activeFloor.value === 'all' || shop.floor === activeFloor.value;
  const categoryMatches = activeCategory.value === '全部' || shop.category === activeCategory.value;
  return floorMatches && categoryMatches;
}));

const selectedShop = computed(() => shops.value.find(shop => shop.id === selectedId.value) ?? null);
const selectedCategory = computed(() => selectedShop.value ? categories.find(category => category.name === selectedShop.value?.category) : undefined);

watch(selectedShop, shop => {
  draft.name = shop?.name ?? '';
  draft.category = shop?.category ?? '餐饮';
  draft.icon = shop?.icon ?? 'coffee';
  draft.description = shop?.description ?? '';
}, { immediate: true });

watch([shops, activeFloor, activeCategory, selectedId], () => {
  renderMall();
}, { deep: true });

onMounted(() => {
  initScene();
  window.addEventListener('resize', resizeScene);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeScene);
  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
  }
  renderer?.domElement.removeEventListener('click', handleCanvasClick);
  renderer?.domElement.removeEventListener('pointerdown', handlePointerDown);
  renderer?.domElement.removeEventListener('pointermove', handlePointerMove);
  renderer?.domElement.removeEventListener('pointerup', handlePointerUp);
  renderer?.dispose();
  controls?.dispose();
});

function normalizeIcon(icon: string): ShopIcon {
  if (icon === 'shopping-bag') return 'bag';
  if (icon === 'store') return 'bag';
  return icon as ShopIcon;
}

function loadShops(): Shop[] {
  const saved = window.localStorage.getItem('mall-360-store-map-shops');
  if (!saved) {
    return defaultShops;
  }

  try {
    return JSON.parse(saved).map((shop: Shop) => ({ ...shop, icon: normalizeIcon(shop.icon) }));
  } catch {
    return defaultShops;
  }
}

function initScene(): void {
  if (!canvasHost.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#eef3f6');

  camera = new THREE.PerspectiveCamera(45, canvasHost.value.clientWidth / canvasHost.value.clientHeight, 0.1, 1000);
  camera.position.set(95, 92, 115);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvasHost.value.clientWidth, canvasHost.value.clientHeight);
  renderer.shadowMap.enabled = true;
  canvasHost.value.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 22, 0);
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 70;
  controls.maxDistance = 220;

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  renderer.domElement.addEventListener('click', handleCanvasClick);
  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  renderer.domElement.addEventListener('pointermove', handlePointerMove);
  renderer.domElement.addEventListener('pointerup', handlePointerUp);

  const ambient = new THREE.HemisphereLight('#ffffff', '#b9c4cf', 2.8);
  scene.add(ambient);

  const light = new THREE.DirectionalLight('#ffffff', 2.8);
  light.position.set(60, 100, 40);
  light.castShadow = true;
  scene.add(light);

  renderMall();
  animate();
}

function renderMall(): void {
  if (!scene) return;

  shopMeshes.clear();
  floorMeshes.clear();
  removeDrawingPreview();
  scene.children
    .filter(child => child.userData.mallObject)
    .forEach(child => scene?.remove(child));

  const root = new THREE.Group();
  root.userData.mallObject = true;
  scene.add(root);

  const floors = activeFloor.value === 'all' ? [1, 2, 3, 4, 5] : [activeFloor.value];
  floors.forEach((floor, index) => {
    const y = activeFloor.value === 'all' ? (floor - 1) * 16 : 0;
    const floorGroup = new THREE.Group();
    floorGroup.position.y = y;
    floorGroup.userData.floor = floor;

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(88, 1.8, 62),
      new THREE.MeshStandardMaterial({ color: floor === activeFloor.value ? '#dcecff' : '#ffffff', roughness: 0.82 })
    );
    slab.receiveShadow = true;
    slab.position.y = -0.9;
    slab.userData.floor = floor;
    floorGroup.add(slab);

    const hitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(88, 62),
      new THREE.MeshBasicMaterial({ color: '#12a594', transparent: true, opacity: 0.001, side: THREE.DoubleSide })
    );
    hitPlane.rotation.x = -Math.PI / 2;
    hitPlane.position.y = 0.28;
    hitPlane.userData.floor = floor;
    floorMeshes.set(floor, hitPlane);
    floorGroup.add(hitPlane);

    const atrium = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.25, 16),
      new THREE.MeshStandardMaterial({ color: '#b8d7e8', roughness: 0.35, transparent: true, opacity: 0.8 })
    );
    atrium.position.y = 0.25;
    floorGroup.add(atrium);

    const floorLabel = createTextSprite(`${floor}F`, '#253241', 42);
    floorLabel.position.set(-50, 4, 32);
    floorGroup.add(floorLabel);

    shops.value
      .filter(shop => shop.floor === floor)
      .forEach(shop => {
        const isVisible = visibleShops.value.some(item => item.id === shop.id);
        const shopGroup = createShopMesh(shop, isVisible);
        floorGroup.add(shopGroup);
        shopMeshes.set(shop.id, shopGroup);
      });

    if (activeFloor.value === 'all' && index < floors.length - 1) {
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 14, 16),
        new THREE.MeshStandardMaterial({ color: '#9aa7b2', roughness: 0.7 })
      );
      column.position.set(42, 8, 28);
      floorGroup.add(column);
    }

    root.add(floorGroup);
  });
}

function createShopMesh(shop: Shop, isVisible: boolean): THREE.Group {
  const group = new THREE.Group();
  group.position.set(shop.x, 1.2, shop.z);
  group.userData.shopId = shop.id;

  const selected = selectedId.value === shop.id;
  const color = isVisible ? categoryColor(shop.category) : '#cad1d8';
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(shop.width, selected ? 4.2 : 3.2, shop.depth),
    new THREE.MeshStandardMaterial({ color, roughness: 0.58, metalness: 0.02, transparent: !isVisible, opacity: isVisible ? 1 : 0.25 })
  );
  body.castShadow = true;
  body.userData.shopId = shop.id;
  group.add(body);

  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(body.geometry),
    new THREE.LineBasicMaterial({ color: selected ? '#101820' : '#ffffff', linewidth: 2 })
  );
  edge.userData.shopId = shop.id;
  group.add(edge);

  const label = createTextSprite(iconText(shop.icon) + ' ' + shop.name, '#17202a', selected ? 34 : 27);
  label.position.set(0, selected ? 7.2 : 6.2, 0);
  label.userData.shopId = shop.id;
  group.add(label);

  return group;
}

function createTextSprite(text: string, color: string, size: number): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  canvas.width = 512;
  canvas.height = 128;
  context.fillStyle = 'rgba(255, 255, 255, 0.88)';
  roundRect(context, 20, 18, 472, 86, 18);
  context.fill();
  context.font = `700 ${size}px "Microsoft YaHei", sans-serif`;
  context.fillStyle = color;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, 256, 62, 430);

  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(22, 5.5, 1);
  return sprite;
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function animate(): void {
  animationFrame = requestAnimationFrame(animate);
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

function resizeScene(): void {
  if (!canvasHost.value || !renderer || !camera) return;
  camera.aspect = canvasHost.value.clientWidth / canvasHost.value.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(canvasHost.value.clientWidth, canvasHost.value.clientHeight);
}

function handleCanvasClick(event: MouseEvent): void {
  if (toolMode.value === 'draw') return;
  if (!renderer || !camera || !raycaster || !pointer) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const intersects = raycaster.intersectObjects([...shopMeshes.values()], true);
  const hit = intersects.find(item => item.object.userData.shopId);
  if (hit?.object.userData.shopId) {
    selectShop(hit.object.userData.shopId);
  }
}

function handlePointerDown(event: PointerEvent): void {
  if (toolMode.value !== 'draw' || event.button !== 0) return;
  const hit = getFloorHit(event);
  if (!hit || hit.floor !== drawFloor.value) return;
  drawingStart = { floor: hit.floor, x: hit.x, z: hit.z };
  if (controls) controls.enabled = false;
  updateDrawingPreview(hit.floor, hit.x, hit.z, hit.x, hit.z);
}

function handlePointerMove(event: PointerEvent): void {
  if (!drawingStart) return;
  const hit = getFloorHit(event);
  if (!hit) return;
  updateDrawingPreview(drawingStart.floor, drawingStart.x, drawingStart.z, hit.x, hit.z);
}

function handlePointerUp(event: PointerEvent): void {
  if (!drawingStart) return;
  const hit = getFloorHit(event);
  if (controls) controls.enabled = true;

  if (hit) {
    const width = Math.abs(hit.x - drawingStart.x);
    const depth = Math.abs(hit.z - drawingStart.z);
    if (width >= 5 && depth >= 5) {
      const nextShop: Shop = {
        id: `custom-${Date.now()}`,
        floor: drawingStart.floor,
        name: `新店铺 ${shops.value.filter(shop => shop.floor === drawingStart?.floor).length + 1}`,
        icon: 'bag',
        category: '生活',
        description: '自定义绘制的店铺。',
        x: clamp((hit.x + drawingStart.x) / 2, -39, 39),
        z: clamp((hit.z + drawingStart.z) / 2, -26, 26),
        width: clamp(width, 5, 40),
        depth: clamp(depth, 5, 28)
      };
      shops.value = [...shops.value, nextShop];
      selectedId.value = nextShop.id;
      activeFloor.value = nextShop.floor;
    }
  }

  drawingStart = null;
  removeDrawingPreview();
}

function getFloorHit(event: PointerEvent): { floor: Shop['floor']; x: number; z: number } | null {
  if (!renderer || !camera || !raycaster || !pointer) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const targetFloors = activeFloor.value === 'all'
    ? [floorMeshes.get(drawFloor.value)].filter(Boolean)
    : [floorMeshes.get(activeFloor.value)].filter(Boolean);
  const intersects = raycaster.intersectObjects(targetFloors as THREE.Object3D[], false);
  const hit = intersects[0];
  if (hit?.object.userData.floor) {
    return {
      floor: hit.object.userData.floor,
      x: clamp(hit.point.x, -44, 44),
      z: clamp(hit.point.z, -31, 31)
    };
  }

  const floor = activeFloor.value === 'all' ? drawFloor.value : activeFloor.value;
  const y = activeFloor.value === 'all' ? (floor - 1) * 16 + 0.28 : 0.28;
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y);
  const fallbackPoint = new THREE.Vector3();
  const hasPoint = raycaster.ray.intersectPlane(plane, fallbackPoint);
  if (!hasPoint) return null;

  return {
    floor,
    x: clamp(fallbackPoint.x, -44, 44),
    z: clamp(fallbackPoint.z, -31, 31)
  };
}

function updateDrawingPreview(floor: Shop['floor'], startX: number, startZ: number, endX: number, endZ: number): void {
  if (!scene) return;
  removeDrawingPreview();

  const width = Math.max(Math.abs(endX - startX), 1);
  const depth = Math.max(Math.abs(endZ - startZ), 1);
  drawingPreview = new THREE.Mesh(
    new THREE.BoxGeometry(width, 3.6, depth),
    new THREE.MeshStandardMaterial({ color: '#12a594', roughness: 0.52, transparent: true, opacity: 0.62 })
  );
  drawingPreview.userData.mallObject = true;
  drawingPreview.position.set(
    (startX + endX) / 2,
    activeFloor.value === 'all' ? (floor - 1) * 16 + 1.8 : 1.8,
    (startZ + endZ) / 2
  );
  scene.add(drawingPreview);
}

function removeDrawingPreview(): void {
  if (drawingPreview && scene) {
    scene.remove(drawingPreview);
    drawingPreview.geometry.dispose();
    if (Array.isArray(drawingPreview.material)) {
      drawingPreview.material.forEach(material => material.dispose());
    } else {
      drawingPreview.material.dispose();
    }
  }
  drawingPreview = null;
}

function selectShop(id: string): void {
  selectedId.value = id;
  const shop = shops.value.find(item => item.id === id);
  if (shop && activeFloor.value !== 'all' && activeFloor.value !== shop.floor) {
    activeFloor.value = shop.floor;
  }
}

function applyDraft(): void {
  if (!selectedId.value) return;
  shops.value = shops.value.map(shop => shop.id === selectedId.value
    ? { ...shop, name: draft.name, category: draft.category, icon: draft.icon, description: draft.description }
    : shop);
}

function setIcon(icon: ShopIcon): void {
  draft.icon = icon;
  applyDraft();
}

function setToolMode(mode: ToolMode): void {
  toolMode.value = mode;
  if (mode === 'draw') {
    activeFloor.value = drawFloor.value;
    focusDrawFloor();
  } else if (controls) {
    controls.enabled = true;
  }
}

function focusDrawFloor(): void {
  activeFloor.value = drawFloor.value;
}

function clearCurrentFloor(): void {
  shops.value = shops.value.filter(shop => shop.floor !== drawFloor.value);
  if (selectedShop.value?.floor === drawFloor.value) {
    selectedId.value = null;
  }
}

function resetDemo(): void {
  shops.value = defaultShops.map(shop => ({ ...shop }));
  selectedId.value = null;
  activeFloor.value = 'all';
  toolMode.value = 'view';
  saveShops();
}

function deleteSelectedShop(): void {
  if (!selectedId.value) return;
  shops.value = shops.value.filter(shop => shop.id !== selectedId.value);
  selectedId.value = null;
}

function saveShops(): void {
  window.localStorage.setItem('mall-360-store-map-shops', JSON.stringify(shops.value));
}

function resetCamera(): void {
  if (!camera || !controls) return;
  const targetY = activeFloor.value === 'all' ? 32 : 0;
  camera.position.set(95, activeFloor.value === 'all' ? 92 : 70, 115);
  controls.target.set(0, targetY, 0);
  controls.update();
}

function categoryColor(category: string): string {
  return categories.find(item => item.name === category)?.color ?? '#253241';
}

function iconText(icon: ShopIcon): string {
  return {
    coffee: '☕',
    shirt: '衣',
    phone: '数',
    food: '食',
    cinema: '影',
    game: '玩',
    beauty: '美',
    home: '家',
    bag: '购',
    watch: '品'
  }[icon];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

watch(activeFloor, async floor => {
  await nextTick();
  if (!camera || !controls) return;
  const targetY = floor === 'all' ? 32 : 0;
  controls.target.set(0, targetY, 0);
  camera.position.set(95, floor === 'all' ? 92 : 70, 115);
  controls.update();
});
</script>
