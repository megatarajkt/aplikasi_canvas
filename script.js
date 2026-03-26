// --- Bagian JavaScript utama ---
const canvas = document.getElementById('imageCanvas');
const ctx = canvas.getContext('2d');
const lockAspectCheckbox = document.getElementById('lockAspectRatio');
const downloadBtn = document.getElementById('downloadBtn');
const fileInput = document.getElementById('fileInput');
const bgOptions = document.getElementsByName('bgOption');
// Template elements
const templateInput = document.getElementById('templateInput');
const templateGallery = document.getElementById('templateGallery');
const clearTemplateBtn = document.getElementById('clearTemplateBtn');
let backgroundOption = 'white';
const images = [];
let activeImageIndex = null;
let resizingCorner = null;
let dragging = false;
let dragOffsetX = 0, dragOffsetY = 0;
const handleSize = 10;
const SNAP_THRESHOLD = 7;
// Template variables
let templates = [];
let activeTemplate = null;
let templateImgObj = null; // Perbaikan: cache image template
const TEMPLATE_STORAGE_KEY = 'canvasTemplates';
const ACTIVE_TEMPLATE_KEY = 'activeTemplate';
const texts = [];
let activeTextIndex = null;
let draggingText = false;
let dragTextOffsetX = 0, dragTextOffsetY = 0;
const addTextBtn = document.getElementById('addTextBtn');
const textInput = document.getElementById('textInput');
const fontFamily = document.getElementById('fontFamily');
const fontSize = document.getElementById('fontSize');
const fontColor = document.getElementById('fontColor');
const borderColor = document.getElementById('borderColor');
const borderWidth = document.getElementById('borderWidth');
const boldBtn = document.getElementById('boldBtn');
const italicBtn = document.getElementById('italicBtn');
const underlineBtn = document.getElementById('underlineBtn');
const strikeBtn = document.getElementById('strikeBtn');
let isBold = false;
let isItalic = false;
let isUnderline = false;
let isStrike = false;
// Template Management Functions
function loadTemplatesFromStorage() {
  try {
    const stored = localStorage.getItem(TEMPLATE_STORAGE_KEY);
    if (stored) {
      templates = JSON.parse(stored);
    }
    const activeTemplateId = localStorage.getItem(ACTIVE_TEMPLATE_KEY);
    if (activeTemplateId) {
      activeTemplate = templates.find(t => t.id === activeTemplateId) || null;
      if (activeTemplate) {
        templateImgObj = new Image();
        templateImgObj.src = activeTemplate.dataUrl;
        templateImgObj.onload = () => draw();
      }
    }
  } catch (error) {
    templates = [];
    activeTemplate = null;
    templateImgObj = null;
  }
  updateTemplateGallery();
}
function saveTemplatesToStorage() {
  try {
    localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(templates));
    if (activeTemplate) {
      localStorage.setItem(ACTIVE_TEMPLATE_KEY, activeTemplate.id);
    } else {
      localStorage.removeItem(ACTIVE_TEMPLATE_KEY);
    }
  } catch (error) {}
}
function generateTemplateId() {
  return 'template_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}
function addTemplate(imageDataUrl, name = 'Template') {
  const template = {
    id: generateTemplateId(),
    name: name,
    dataUrl: imageDataUrl,
    createdAt: new Date().toISOString()
  };
  templates.push(template);
  saveTemplatesToStorage();
  updateTemplateGallery();
  return template;
}
function removeTemplate(templateId) {
  templates = templates.filter(t => t.id !== templateId);
  if (activeTemplate && activeTemplate.id === templateId) {
    activeTemplate = null;
    templateImgObj = null;
    draw();
  }
  saveTemplatesToStorage();
  updateTemplateGallery();
}
function setActiveTemplate(templateId) {
  activeTemplate = templates.find(t => t.id === templateId) || null;
  if (activeTemplate) {
    templateImgObj = new Image();
    templateImgObj.src = activeTemplate.dataUrl;
    templateImgObj.onload = () => draw();
  } else {
    templateImgObj = null;
    draw();
  }
  saveTemplatesToStorage();
  updateTemplateGallery();
  draw();
}
function updateTemplateGallery() {
  templateGallery.innerHTML = '';

  // Ambil maksimal 2 template terakhir
  const visibleTemplates = templates.slice(-3);

  visibleTemplates.forEach(template => {
    const templateItem = document.createElement('div');
    templateItem.className = 'template-item';

    if (activeTemplate && activeTemplate.id === template.id) {
      templateItem.classList.add('active');
    }

    const img = document.createElement('img');
    img.src = template.dataUrl;
    img.alt = template.name;
    img.title = template.name;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.innerHTML = '×';
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      if (confirm('Hapus template ini?')) {
        removeTemplate(template.id);
      }
    };

    templateItem.onclick = () => {
      if (activeTemplate && activeTemplate.id === template.id) {
        activeTemplate = null;
        templateImgObj = null;
        draw();
      } else {
        setActiveTemplate(template.id);
      }
    };

    templateItem.appendChild(img);
    templateItem.appendChild(deleteBtn);
    templateGallery.appendChild(templateItem);
  });

  if (templates.length === 0) {
    const noTemplates = document.createElement('div');
    noTemplates.className = 'no-template';
    noTemplates.textContent = 'Belum ada template. Upload template pertama Anda!';
    templateGallery.appendChild(noTemplates);
  }
}

templateInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  handleTemplateFile(file);
  templateInput.value = '';
});
function handleTemplateFile(file) {
  if (!file.type.match(/image.*/)) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    const templateName = file.name.split('.')[0] || 'Template';
    const template = addTemplate(event.target.result, templateName);
    setActiveTemplate(template.id);
    templateInput.value = '';
  };
  reader.readAsDataURL(file);
}
document.querySelector('.template-section').addEventListener('paste', function(e) {
  const items = (e.clipboardData || e.originalEvent.clipboardData).items;
  for (let i = 0; i < items.length; i++) {
    if (items[i].type.indexOf('image') !== -1) {
      const file = items[i].getAsFile();
      handleTemplateFile(file);
      e.preventDefault();
      break;
    }
  }
});
clearTemplateBtn.addEventListener('click', () => {
  if (activeTemplate) {
    activeTemplate = null;
    templateImgObj = null;
    saveTemplatesToStorage();
    updateTemplateGallery();
    draw();
  }
});
function updateStyleButtons() {
  boldBtn.classList.toggle('selected', isBold);
  italicBtn.classList.toggle('selected', isItalic);
  underlineBtn.classList.toggle('selected', isUnderline);
  strikeBtn.classList.toggle('selected', isStrike);
}
boldBtn.onclick = () => { isBold = !isBold; updateStyleButtons(); if (activeTextIndex !== null) { texts[activeTextIndex].bold = isBold; draw(); } }
italicBtn.onclick = () => { isItalic = !isItalic; updateStyleButtons(); if (activeTextIndex !== null) { texts[activeTextIndex].italic = isItalic; draw(); } }
underlineBtn.onclick = () => { isUnderline = !isUnderline; updateStyleButtons(); if (activeTextIndex !== null) { texts[activeTextIndex].underline = isUnderline; draw(); } }
strikeBtn.onclick = () => { isStrike = !isStrike; updateStyleButtons(); if (activeTextIndex !== null) { texts[activeTextIndex].strike = isStrike; draw(); } }
bgOptions.forEach(radio => {
  radio.addEventListener('change', () => {
    backgroundOption = document.querySelector('input[name="bgOption"]:checked').value;
    draw();
  });
});
fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  handleImageFile(file);
  fileInput.value = '';
});
function handleImageFile(file) {
  if (!file.type.match(/image.*/)) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      const aspectRatio = img.width / img.height;
      let width, height, x, y;
      if (img.width === img.height && canvas.width === canvas.height) {
        width = canvas.width;
        height = canvas.height;
        x = 0;
        y = 0;
      } else {
        width = Math.min(img.width, canvas.width * 0.9);
        height = width / aspectRatio;
        if (height > canvas.height * 0.9) {
          height = Math.min(img.height, canvas.height * 0.9);
          width = height * aspectRatio;
        }
        x = (canvas.width - width) / 2;
        y = (canvas.height - height) / 2;
      }
      images.push({ img, x, y, width, height, aspectRatio });
      activeImageIndex = images.length - 1;
      draw();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}
window.addEventListener('paste', (e) => {
  if (document.activeElement === textInput) return;
  const items = (e.clipboardData || e.originalEvent.clipboardData).items;
  for (let i = 0; i < items.length; i++) {
    if (items[i].type.indexOf('image') !== -1) {
      const file = items[i].getAsFile();
      handleImageFile(file);
      e.preventDefault();
      break;
    }
  }
});
canvas.addEventListener('dragover', function(e) { e.preventDefault(); });
canvas.addEventListener('drop', function(e) {
  e.preventDefault();
  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
    Array.from(e.dataTransfer.files).forEach(handleImageFile);
  }
});
addTextBtn.onclick = () => {
  const text = textInput.value.trim();
  if (!text) return;
  const x = canvas.width / 2;
  const y = canvas.height / 2;
  const newText = {
    text,
    x,
    y,
    fontFamily: fontFamily.value,
    fontSize: parseInt(fontSize.value),
    color: fontColor.value,
    borderColor: borderColor.value,
    borderWidth: parseInt(borderWidth.value),
    bold: isBold,
    italic: isItalic,
    underline: isUnderline,
    strike: isStrike,
  };
  texts.push(newText);
  activeTextIndex = texts.length - 1;
  draw();
};
[textInput, fontFamily, fontSize, fontColor, borderColor, borderWidth].forEach(input => {
  input.addEventListener('input', () => {
    if (activeTextIndex !== null) {
      const t = texts[activeTextIndex];
      t.text = textInput.value;
      t.fontFamily = fontFamily.value;
      t.fontSize = parseInt(fontSize.value);
      t.color = fontColor.value;
      t.borderColor = borderColor.value;
      t.borderWidth = parseInt(borderWidth.value);
      draw();
    }
  });
});
function snapImage(imgObj) {
  const cx = imgObj.x + imgObj.width/2;
  const cy = imgObj.y + imgObj.height/2;
  let snapped = false;
  if (Math.abs(cx - canvas.width/2) < SNAP_THRESHOLD) {
    imgObj.x += (canvas.width/2 - cx);
    snapped = true;
  }
  if (Math.abs(cy - canvas.height/2) < SNAP_THRESHOLD) {
    imgObj.y += (canvas.height/2 - cy);
    snapped = true;
  }
  const corners = [
    {tx: 0, ty: 0},
    {tx: canvas.width - imgObj.width, ty: 0},
    {tx: 0, ty: canvas.height - imgObj.height},
    {tx: canvas.width - imgObj.width, ty: canvas.height - imgObj.height}
  ];
  corners.forEach(({tx,ty})=>{
    if (Math.abs(imgObj.x-tx) < SNAP_THRESHOLD && Math.abs(imgObj.y-ty) < SNAP_THRESHOLD) {
      imgObj.x = tx; imgObj.y = ty; snapped = true;
    }
  });
  return snapped;
}
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Background
  if (backgroundOption === 'white') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else if (backgroundOption === 'transparent') {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  // 2. Produk (gambar upload/paste)
  images.forEach((imgObj, index) => {
    ctx.drawImage(imgObj.img, imgObj.x, imgObj.y, imgObj.width, imgObj.height);
    if (index === activeImageIndex) {
      drawHandles(imgObj);
      // drawSnapGuides(imgObj); // Snap guide tidak aktif
    }
  });

  // 3. Template PNG (motif/logo transparan)
  if (activeTemplate && templateImgObj && templateImgObj.complete) {
    ctx.drawImage(templateImgObj, 0, 0, canvas.width, canvas.height);
  }

  // 4. Teks
  texts.forEach((txt, index) => {
    let fontStyle = '';
    if (txt.italic) fontStyle += 'italic ';
    if (txt.bold) fontStyle += 'bold ';
    fontStyle += `${txt.fontSize}px "${txt.fontFamily}"`;
    ctx.font = fontStyle;
    ctx.textBaseline = 'top';
    ctx.lineJoin = 'round';
    if (txt.borderWidth > 0) {
      ctx.lineWidth = txt.borderWidth;
      ctx.strokeStyle = txt.borderColor;
      ctx.strokeText(txt.text, txt.x, txt.y);
    }
    ctx.fillStyle = txt.color;
    ctx.fillText(txt.text, txt.x, txt.y);

    // Underline & Strikethrough
    if (txt.underline || txt.strike) {
      const textMetrics = ctx.measureText(txt.text);
      let lineY;
      if (txt.underline) {
        lineY = txt.y + txt.fontSize;
        ctx.strokeStyle = txt.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(txt.x, lineY);
        ctx.lineTo(txt.x + textMetrics.width, lineY);
        ctx.stroke();
      }
      if (txt.strike) {
        lineY = txt.y + txt.fontSize / 2;
        ctx.strokeStyle = txt.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(txt.x, lineY);
        ctx.lineTo(txt.x + textMetrics.width, lineY);
        ctx.stroke();
      }
    }
    if (index === activeTextIndex) drawTextBox(txt);
  });
}
function drawHandles(imgObj) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  const corners = [
    [imgObj.x, imgObj.y],
    [imgObj.x + imgObj.width, imgObj.y],
    [imgObj.x, imgObj.y + imgObj.height],
    [imgObj.x + imgObj.width, imgObj.y + imgObj.height],
  ];
  corners.forEach(([cx, cy], idx) => {
    ctx.fillRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
  });
}
function drawTextBox(txt) {
  ctx.save();
  ctx.strokeStyle = '#2196F3';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 3]);
  ctx.font = `${txt.bold ? 'bold' : ''} ${txt.italic ? 'italic' : ''} ${txt.fontSize}px "${txt.fontFamily}"`;
  const textMetrics = ctx.measureText(txt.text);
  ctx.strokeRect(txt.x - 4, txt.y - 4, textMetrics.width + 8, txt.fontSize + 8);
  ctx.restore();
}
canvas.addEventListener('mousedown', (e) => {
  if (document.activeElement === textInput) return;
  const x = e.offsetX, y = e.offsetY;
  if (activeImageIndex !== null) {
    const img = images[activeImageIndex];
    const corners = [
      [img.x, img.y],
      [img.x + img.width, img.y],
      [img.x, img.y + img.height],
      [img.x + img.width, img.y + img.height]
    ];
    for (let i = 0; i < corners.length; i++) {
      const [cx, cy] = corners[i];
      if (x >= cx - handleSize && x <= cx + handleSize &&
          y >= cy - handleSize && y <= cy + handleSize) {
        resizingCorner = i;
        dragging = false;
        return;
      }
    }
  }
  let foundImage = false;
  for (let i = images.length - 1; i >= 0; i--) {
    const img = images[i];
    if (
      x >= img.x && x <= img.x + img.width &&
      y >= img.y && y <= img.y + img.height
    ) {
      activeImageIndex = i;
      dragging = true;
      dragOffsetX = x - img.x;
      dragOffsetY = y - img.y;
      draw();
      foundImage = true;
      return;
    }
  }
  let foundText = false;
  for (let i = texts.length - 1; i >= 0; i--) {
    const txt = texts[i];
    ctx.font = `${txt.bold ? 'bold' : ''} ${txt.italic ? 'italic' : ''} ${txt.fontSize}px "${txt.fontFamily}"`;
    const width = ctx.measureText(txt.text).width;
    const height = txt.fontSize;
    if (x >= txt.x && x <= txt.x + width && y >= txt.y && y <= txt.y + height) {
      activeTextIndex = i;
      foundText = true;
      draggingText = true;
      dragTextOffsetX = x - txt.x;
      dragTextOffsetY = y - txt.y;
      textInput.value = txt.text;
      fontFamily.value = txt.fontFamily;
      fontSize.value = txt.fontSize;
      fontColor.value = txt.color;
      borderColor.value = txt.borderColor;
      borderWidth.value = txt.borderWidth;
      isBold = txt.bold;
      isItalic = txt.italic;
      isUnderline = txt.underline;
      isStrike = txt.strike;
      updateStyleButtons();
      draw();
      return;
    }
  }
  if (!foundText) {
    activeTextIndex = null;
    draggingText = false;
    updateStyleButtons();
    draw();
  }
});
canvas.addEventListener('mousemove', (e) => {
  const x = e.offsetX, y = e.offsetY;
  if (resizingCorner !== null && activeImageIndex !== null) {
    const img = images[activeImageIndex];
    let newX = img.x, newY = img.y, newWidth = img.width, newHeight = img.height;
    switch (resizingCorner) {
      case 0: // kiri atas
        newWidth = img.x + img.width - x;
        newHeight = img.y + img.height - y;
        newX = x;
        newY = y;
        break;
      case 1: // kanan atas (perbaikan)
        newWidth = x - img.x;
        newHeight = img.y + img.height - y;
        newY = y;
        break;
      case 2: // kiri bawah
        newWidth = img.x + img.width - x;
        newHeight = y - img.y;
        newX = x;
        break;
      case 3: // kanan bawah
        newWidth = x - img.x;
        newHeight = y - img.y;
        break;
    }
    if (lockAspectCheckbox.checked) {
      const ratio = img.aspectRatio;
      if (newWidth / newHeight > ratio) {
        newWidth = newHeight * ratio;
      } else {
        newHeight = newWidth / ratio;
      }
      if (resizingCorner === 0) {
        newX = img.x + img.width - newWidth;
        newY = img.y + img.height - newHeight;
      } else if (resizingCorner === 1) {
        newY = img.y + img.height - newHeight;
      } else if (resizingCorner === 2) {
        newX = img.x + img.width - newWidth;
      }
    }
    if (newWidth > 30 && newHeight > 30) {
      img.x = newX;
      img.y = newY;
      img.width = newWidth;
      img.height = newHeight;
      snapImage(img);
      draw();
    }
  }
  else if (dragging && activeImageIndex !== null) {
    const img = images[activeImageIndex];
    img.x = x - dragOffsetX;
    img.y = y - dragOffsetY;
    snapImage(img);
    draw();
  }
  else if (draggingText && activeTextIndex !== null) {
    const txt = texts[activeTextIndex];
    txt.x = x - dragTextOffsetX;
    txt.y = y - dragTextOffsetY;
    draw();
  }
});
canvas.addEventListener('mouseup', () => {
  dragging = false;
  draggingText = false;
  resizingCorner = null;
});
canvas.addEventListener('mouseleave', () => {
  dragging = false;
  draggingText = false;
  resizingCorner = null;
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Delete' || e.key === 'Backspace') && document.activeElement !== textInput) {
    if (activeTextIndex !== null) {
      texts.splice(activeTextIndex, 1);
      activeTextIndex = null;
      draw();
      e.preventDefault();
    } else if (activeImageIndex !== null) {
      images.splice(activeImageIndex, 1);
      activeImageIndex = null;
      draw();
      e.preventDefault();
    }
  }
});
downloadBtn.addEventListener('click', () => {
  const tmpCanvas = document.createElement('canvas');
  tmpCanvas.width = canvas.width;
  tmpCanvas.height = canvas.height;
  const tmpCtx = tmpCanvas.getContext('2d');
  if (backgroundOption === 'white') {
    tmpCtx.fillStyle = '#fff';
    tmpCtx.fillRect(0, 0, tmpCanvas.width, tmpCanvas.height);
  } else if (backgroundOption === 'transparent') {
    tmpCtx.clearRect(0, 0, tmpCanvas.width, tmpCanvas.height);
  }
  const drawFinalContent = () => {
    images.forEach(imgObj => {
      tmpCtx.drawImage(imgObj.img, imgObj.x, imgObj.y, imgObj.width, imgObj.height);
    });
    if (activeTemplate && templateImgObj && templateImgObj.complete) {
      tmpCtx.drawImage(templateImgObj, 0, 0, tmpCanvas.width, tmpCanvas.height);
    }
    texts.forEach(txt => {
      let fontStyle = '';
      if (txt.italic) fontStyle += 'italic ';
      if (txt.bold) fontStyle += 'bold ';
      fontStyle += `${txt.fontSize}px "${txt.fontFamily}"`;
      tmpCtx.font = fontStyle;
      tmpCtx.textBaseline = 'top';
      tmpCtx.lineJoin = 'round';
      if (txt.borderWidth > 0) {
        tmpCtx.lineWidth = txt.borderWidth;
        tmpCtx.strokeStyle = txt.borderColor;
        tmpCtx.strokeText(txt.text, txt.x, txt.y);
      }
      tmpCtx.fillStyle = txt.color;
      tmpCtx.fillText(txt.text, txt.x, txt.y);
      if (txt.underline || txt.strike) {
        const textMetrics = tmpCtx.measureText(txt.text);
        let lineY;
        if (txt.underline) {
          lineY = txt.y + txt.fontSize;
          tmpCtx.strokeStyle = txt.color;
          tmpCtx.lineWidth = 2;
          tmpCtx.beginPath();
          tmpCtx.moveTo(txt.x, lineY);
          tmpCtx.lineTo(txt.x + textMetrics.width, lineY);
          tmpCtx.stroke();
        }
        if (txt.strike) {
          lineY = txt.y + txt.fontSize / 2;
          tmpCtx.strokeStyle = txt.color;
          tmpCtx.lineWidth = 2;
          tmpCtx.beginPath();
          tmpCtx.moveTo(txt.x, lineY);
          tmpCtx.lineTo(txt.x + textMetrics.width, lineY);
          tmpCtx.stroke();
        }
      }
    });
    const link = document.createElement('a');
    link.download = 'canvas-image-with-template.png';
    link.href = tmpCanvas.toDataURL('image/png');
    link.click();
  };
  drawFinalContent();
});
// Inisialisasi
loadTemplatesFromStorage();
draw();
updateStyleButtons();

const clearAllTemplatesBtn = document.getElementById('clearAllTemplatesBtn');

if (clearAllTemplatesBtn) {
  clearAllTemplatesBtn.addEventListener('click', () => {
    if (!templates.length) {
      alert('Tidak ada template yang tersimpan.');
      return;
    }

    const confirmDelete = confirm(
      'Semua template yang tersimpan akan dihapus dari browser.\nTindakan ini tidak bisa dibatalkan.\n\nLanjutkan?'
    );

    if (!confirmDelete) return;

    // Hapus semua data template
    templates = [];
    activeTemplate = null;
    templateImgObj = null;

    localStorage.removeItem(TEMPLATE_STORAGE_KEY);
    localStorage.removeItem(ACTIVE_TEMPLATE_KEY);

    updateTemplateGallery();
    draw();
  });
}
