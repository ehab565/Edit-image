
const upload = document.getElementById("upload");
const img = document.getElementById("img");
const viewport = document.getElementById("viewport");
const zoomControl = document.getElementById("zoom");
const ratios = document.querySelectorAll(".ratio");
const rotateLeftBtn = document.getElementById("rotateLeft");
const rotateRightBtn = document.getElementById("rotateRight");
const flipHBtn = document.getElementById("flipH");
const flipVBtn = document.getElementById("flipV");
const resetBtn = document.getElementById("reset");
const downloadBtn = document.getElementById("download");

/* الفلاتر */
const get = id => document.getElementById(id);
const filtersMap = {
  saturate: get("saturate"),
  contrast: get("contrast"),
  brightness: get("brightness"),
  sepia: get("sepia"),
  grayscale: get("grayscale"),
  blur: get("blur"),
  "hue-rotate": get("hue-rotate"),
  invert: get("invert"),
  opacity: get("opacity"),
  exposure: get("exposure"),
  temperature: get("temperature"),
  tint: get("tint"),
  vignette: get("vignette"),
  fade: get("fade"),
};


let state = {
  scale: 1,
  translateX: 0,
  translateY: 0,
  rotate: 0,
  flipH: 1,
  flipV: 1,
  aspect: "free" 
};

let imgNatural = { w: 0, h: 0 };


upload.addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    img.src = reader.result;
    img.onload = () => {
      // ضبط الأبعاد الطبيعية
      imgNatural.w = img.naturalWidth;
      imgNatural.h = img.naturalHeight;

      // إعادة ضبط الحالة
      state.scale = 1;
      state.translateX = 0;
      state.translateY = 0;
      state.rotate = 0;
      state.flipH = 1;
      state.flipV = 1;
      applyTransform();
      applyFilters();
    };
  };
  reader.readAsDataURL(file);
});


function buildFilterString() {
 
  const s = filtersMap.saturate.value;
  const c = filtersMap.contrast.value;
  const b = filtersMap.brightness.value;
  const sp = filtersMap.sepia.value;
  const g = filtersMap.grayscale.value;
  const bl = filtersMap.blur.value;
  const hr = filtersMap["hue-rotate"].value;
  const inv = filtersMap.invert.value;
  const op = filtersMap.opacity.value;
  const ex = Number(filtersMap.exposure.value);
  const temp = Number(filtersMap.temperature.value);
  const tint = Number(filtersMap.tint.value);
  const fade = Number(filtersMap.fade.value);


  const exposureAdjust = 100 + ex * 50; 
  const tempSepia = Math.max(0, Math.min(40, Math.abs(temp) * 0.5));
  const tempHue = temp > 0 ? -10 : 10; 
  const tintHue = tint * 0.6;

 
  const fadeContrast = 100 - fade * 30;
  const fadeBrightness = 100 + fade * 10;

  const filterStr = `
    saturate(${s}%)
    contrast(${(c * fadeContrast) / 100}%)
    brightness(${(b * fadeBrightness) / 100}%)
    sepia(${sp}%)
    grayscale(${g})
    blur(${bl}px)
    hue-rotate(${Number(hr) + tempHue + tintHue}deg)
    invert(${inv})
    opacity(${op})
  `;
  return filterStr;
}

function applyFilters() {
  img.style.filter = buildFilterString();
}

/* مراقبة كل منزلق فلتر */
Object.values(filtersMap).forEach(el => {
  el.addEventListener("input", applyFilters);
});


zoomControl.addEventListener("input", () => {
  state.scale = Number(zoomControl.value);
  applyTransform();
});

/* سحب الصورة داخل الإطار (drag) */
let dragging = false;
let lastX = 0, lastY = 0;

viewport.addEventListener("pointerdown", (e) => {
  if (!img.src) return;
  dragging = true;
  viewport.setPointerCapture(e.pointerId);
  lastX = e.clientX;
  lastY = e.clientY;
  viewport.style.cursor = "grabbing";
});
viewport.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;
  state.translateX += dx;
  state.translateY += dy;
  applyTransform();
});
viewport.addEventListener("pointerup", (e) => {
  dragging = false;
  viewport.releasePointerCapture(e.pointerId);
  viewport.style.cursor = "grab";
});
viewport.addEventListener("pointercancel", () => {
  dragging = false;
  viewport.style.cursor = "grab";
});

function applyTransform() {
  const t = `translate(${state.translateX}px, ${state.translateY}px) translate(-50%,-50%) scale(${state.scale * state.flipH}, ${state.scale * state.flipV}) rotate(${state.rotate}deg)`;
  img.style.transform = t;
}

rotateLeftBtn.addEventListener("click", () => {
  state.rotate -= 90;
  applyTransform();
});
rotateRightBtn.addEventListener("click", () => {
  state.rotate += 90;
  applyTransform();
});
flipHBtn.addEventListener("click", () => {
  state.flipH = state.flipH === 1 ? -1 : 1;
  applyTransform();
});
flipVBtn.addEventListener("click", () => {
  state.flipV = state.flipV === 1 ? -1 : 1;
  applyTransform();
});

ratios.forEach(button => {
  button.addEventListener("click", () => {
    ratios.forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    state.aspect = button.dataset.ratio;
    applyAspectToViewport();
  });
});

function applyAspectToViewport() {
  const vp = viewport;
  const parent = vp.parentElement; 
 
  vp.style.width = "100%";
  vp.style.height = "100%";

  const ratio = state.aspect;
  if (ratio === "free") {
    
    vp.style.objectFit = "";
    
    vp.style.maxHeight = "";
  } else {
    const [wStr, hStr] = String(ratio).split("/");
    const r = hStr ? (Number(wStr) / Number(hStr)) : Number(ratio);
    const wrapperWidth = viewport.clientWidth;
    const newHeight = wrapperWidth / r;
   
    const maxH = viewport.parentElement.clientHeight - 20;
    vp.style.height = Math.min(newHeight + "px", maxH + "px");
  }
}


applyAspectToViewport();

resetBtn.addEventListener("click", () => {

  Object.entries(filtersMap).forEach(([k, el]) => {
    if (k === "grayscale" || k === "invert" || k === "opacity" || k === "fade" || k === "vignette") {
      
    }
    
    el.value = el.defaultValue || el.getAttribute("value") || el.min || 0;
  });

  // حالة التحويل
  state.scale = 1;
  state.translateX = 0;
  state.translateY = 0;
  state.rotate = 0;
  state.flipH = 1;
  state.flipV = 1;
  document.querySelectorAll(".ratio").forEach(b => b.classList.remove("active"));
  document.querySelector(".ratio[data-ratio='free']").classList.add("active");
  state.aspect = "free";
  zoomControl.value = 1;
  applyTransform();
  applyFilters();
  applyAspectToViewport();
});

downloadBtn.addEventListener("click", () => {
  if (!img.src) {
    alert("يرجى رفع صورة أولاً.");
    return;
  }

  // نحدد أبعاد القص: نأخذ حجم الـ viewport (المرئي) كمنطقة القص النهائية
  const rect = viewport.getBoundingClientRect();
  const vpWidth = rect.width;
  const vpHeight = rect.height;

  // نستخدم canvas بحجم مناسب: سنتناسب مع أبعاد الصورة الطبيعية ونستخدم علاقة العرض المرئي
  // نحسب مقياس بنسَب بين الصورة الطبيعية وطريقة عرضها داخل الـ viewport.
  // أولاً: نحتاج موقع الصورة بالنسبة للـ viewport: بسبب transform translate(-50%,-50%) + translate(tx,ty)
  // نحسب مركز الصورة في الـ viewport:
  const viewportRect = viewport.getBoundingClientRect();
  const imgRect = img.getBoundingClientRect();

  
  const offsetX = imgRect.left - viewportRect.left;
  const offsetY = imgRect.top - viewportRect.top;

  const displayedWidth = imgRect.width;
  const displayedHeight = imgRect.height;
  const scaleToNaturalX = imgNatural.w / displayedWidth;
  const scaleToNaturalY = imgNatural.h / displayedHeight;

  // canvas بحجم المنطقة التي نريد قصها (نستخدم دقة الصورة الطبيعية)
  const cropWidthPx = Math.round(vpWidth * scaleToNaturalX);
  const cropHeightPx = Math.round(vpHeight * scaleToNaturalY);

  const canvas = document.createElement("canvas");
  canvas.width = cropWidthPx;
  canvas.height = cropHeightPx;
  const ctx = canvas.getContext("2d");

  
  ctx.filter = buildCanvasFilterString();

  
  const sx = Math.round(-offsetX * scaleToNaturalX);
  const sy = Math.round(-offsetY * scaleToNaturalY);
 
  try {
    ctx.drawImage(img, sx, sy, Math.round(displayedWidth * scaleToNaturalX), Math.round(displayedHeight * scaleToNaturalY),
      0, 0, canvas.width, canvas.height);
  } catch (err) {
   
    console.error(err);
    alert("لم يتمكن المحرر من معالجة الصورة (مشكلة CORS أو حجم الصورة كبير جداً). جرب صورة محلية.");
    return;
  }

  // تطبيق vignette و fade و temperature/tint يدوياً بعد الرسم
  applyPostEffects(ctx, canvas);

  // تصدير
  const dataURL = canvas.toDataURL("image/png");
  downloadBtn.href = dataURL;
  downloadBtn.download = "edited-image.png";
  // لتحميل فوري:
  // simulate click on anchor
  setTimeout(()=> downloadBtn.click(), 50);
});

/* بناء فلتر نصي لـ canvas (الذي يدعمه ctx.filter) */
function buildCanvasFilterString() {
  // معظم الفلاتر التي يدعمها ctx.filter مشابهة لـ CSS
  const s = filtersMap.saturate.value;
  const c = filtersMap.contrast.value;
  const b = filtersMap.brightness.value;
  const sp = filtersMap.sepia.value;
  const g = filtersMap.grayscale.value;
  const bl = filtersMap.blur.value;
  const hr = filtersMap["hue-rotate"].value;
  const inv = filtersMap.invert.value;
  const op = filtersMap.opacity.value;
  const ex = Number(filtersMap.exposure.value);
  const fade = Number(filtersMap.fade.value);

  const exposureAdjust = 100 + ex * 50;
  const fadeContrast = 100 - fade * 30;
  const fadeBrightness = 100 + fade * 10;

  const filterStr = `
    saturate(${s}%)
    contrast(${(c * fadeContrast) / 100}%)
    brightness(${(b * fadeBrightness) / 100}%)
    sepia(${sp}%)
    grayscale(${g})
    blur(${bl}px)
    hue-rotate(${hr}deg)
    invert(${inv})
    opacity(${op})
  `;
  return filterStr;
}

/* تطبيق تأثيرات ما بعد الرسم مثل vignette, temperature, tint, fade (باستخدام بيانات البكسل) */
function applyPostEffects(ctx, canvas) {
  const vign = Number(filtersMap.vignette.value);
  const temp = Number(filtersMap.temperature.value);
  const tint = Number(filtersMap.tint.value);
  const fade = Number(filtersMap.fade.value);

  if (vign === 0 && temp === 0 && tint === 0) return;

  const w = canvas.width;
  const h = canvas.height;
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // معالجات بسيطة ومباشرة لكل بكسل
  // temperature: + => دافئ (زيادة الأحمر)، - => بارد (زيادة الأزرق)
  // tint: + => زيادة أخضر أرجواني (تقريب)
  const tFactor = temp / 50; // -1 .. 1
  const tintFactor = tint / 60;

  // مركز الـ vignette
  const cx = w / 2;
  const cy = h / 2;
  const maxDist = Math.sqrt(cx*cx + cy*cy);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let r = data[idx], g = data[idx + 1], b_ = data[idx + 2];

      // temperature
      if (tFactor !== 0) {
        if (tFactor > 0) {
          // دافئ: زيادة الأحمر وتخفيف الأزرق
          r = r + 40 * tFactor;
          b_ = b_ - 20 * tFactor;
        } else {
          // بارد: زيادة الأزرق
          b_ = b_ + 40 * (-tFactor);
          r = r - 10 * (-tFactor);
        }
      }

      // tint: بسيط على القناة الخضراء/أحمر
      if (tintFactor !== 0) {
        g = g + 20 * tintFactor;
        r = r + 8 * tintFactor;
      }

      // fade: مزج مع لون فاتح -> نقوم بتقليل التباين بضرب بقيمة
      if (fade !== 0) {
        const fadeVal = 1 - fade * 0.6;
        r = r * fadeVal + 255 * (1 - fadeVal) * 0.15;
        g = g * fadeVal + 255 * (1 - fadeVal) * 0.15;
        b_ = b_ * fadeVal + 255 * (1 - fadeVal) * 0.15;
      }

      // vignette
      if (vign > 0) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx*dx + dy*dy);
        const v = dist / maxDist; // 0..1
        const vigFactor = 1 - Math.pow(v, 2) * vign * 0.9; // تقليل عند الأطراف
        r *= vigFactor;
        g *= vigFactor;
        b_ *= vigFactor;
      }

      // clamp
      data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b_)));
      // alpha يبقى كما هو
    }
  }
  ctx.putImageData(imageData, 0, 0);
}
