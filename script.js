// script.js
// Watermarkly - Full client-side professional watermark application
// Built with vanilla JS + Canvas API + Tailwind
// Features: live preview, both text + logo support, drag & drop upload, high-res download, localStorage persistence

let originalImage = null
let textWM = {
    enabled: true,
    text: '© Watermarkly',
    color: '#ffffff',
    size: 0.25,
    opacity: 0.65,
    rotation: 0,
    xPercent: 0.80,
    yPercent: 0.85
}
let logoWM = {
    enabled: false,
    logo: null,
    size: 0.15,
    opacity: 0.55,
    rotation: 0,
    xPercent: 0.15,
    yPercent: 0.15
}
let previewCanvas = null
let ctx = null

// Tailwind initialization
function initTailwind() {
    return {
        config(userConfig = {}) {
            return {
                darkMode: 'class',
                content: [],
                theme: {
                    extend: {},
                },
                plugins: [],
                ...userConfig,
            }
        },
        theme: {
            extend: {},
        },
    }
}

// Theme toggle
function toggleTheme() {
    const html = document.documentElement
    const isDark = html.classList.contains('dark')
    if (isDark) {
        html.classList.remove('dark')
        document.getElementById('theme-icon').textContent = '🌙'
        document.getElementById('theme-text').textContent = 'Dark Mode'
    } else {
        html.classList.add('dark')
        document.getElementById('theme-icon').textContent = '☀️'
        document.getElementById('theme-text').textContent = 'Light Mode'
    }
}

// Update slider display values
function updateSliderValue(slider, valueId, suffix) {
    const val = document.getElementById(valueId)
    if (val) val.textContent = slider.value + suffix
}

// Draw watermarks on any canvas (preview or download)
function drawWatermarks(targetCtx, baseWidth, baseHeight) {
    // Logo first
    if (logoWM.enabled && logoWM.logo) {
        targetCtx.save()
        targetCtx.globalAlpha = logoWM.opacity

        const targetW = logoWM.size * baseWidth
        const logoScale = targetW / logoWM.logo.width
        const targetH = logoWM.logo.height * logoScale

        const cx = logoWM.xPercent * baseWidth
        const cy = logoWM.yPercent * baseHeight

        targetCtx.translate(cx, cy)
        targetCtx.rotate((logoWM.rotation * Math.PI) / 180)
        targetCtx.drawImage(logoWM.logo, -targetW / 2, -targetH / 2, targetW, targetH)
        targetCtx.restore()
    }

    // Text second (on top)
    if (textWM.enabled && textWM.text.trim() !== '') {
        targetCtx.save()
        targetCtx.globalAlpha = textWM.opacity

        const targetW = textWM.size * baseWidth

        // Measure text to calculate correct font size
        targetCtx.font = `400px 'Indie Flower'`
        const metrics = targetCtx.measureText(textWM.text)
        const measuredWidth = metrics.width || 1
        const fontSize = 400 * (targetW / measuredWidth)

        targetCtx.font = `${fontSize}px 'Indie Flower'`
        targetCtx.fillStyle = textWM.color
        targetCtx.textAlign = 'center'
        targetCtx.textBaseline = 'middle'

        const cx = textWM.xPercent * baseWidth
        const cy = textWM.yPercent * baseHeight

        targetCtx.translate(cx, cy)
        targetCtx.rotate((textWM.rotation * Math.PI) / 180)
        targetCtx.fillText(textWM.text, 0, 0)
        targetCtx.restore()
    }
}

// Render live preview
function renderPreview() {
    if (!originalImage || !previewCanvas) return

    // Calculate optimal preview size while preserving aspect ratio
    const MAX_W = 860
    const MAX_H = 620
    let previewW = originalImage.width
    let previewH = originalImage.height

    const aspect = previewW / previewH

    if (previewW > MAX_W) {
        previewW = MAX_W
        previewH = previewW / aspect
    }
    if (previewH > MAX_H) {
        previewH = MAX_H
        previewW = previewH * aspect
    }

    previewCanvas.width = Math.floor(previewW)
    previewCanvas.height = Math.floor(previewH)

    ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height)

    // Draw base image
    ctx.drawImage(originalImage, 0, 0, previewCanvas.width, previewCanvas.height)

    // Draw watermarks
    drawWatermarks(ctx, previewCanvas.width, previewCanvas.height)

    // Show live badge
    document.getElementById('live-badge').classList.remove('hidden')
}

// Trigger hidden file input
function triggerUpload() {
    document.getElementById('image-upload').click()
}

// Handle main image upload
function handleFileSelect(e) {
    const file = e.target.files[0]
    if (!file) return
    processImageFile(file)
}

// Drag & drop support
function enableDragDrop() {
    const container = document.getElementById('preview-container')
    const overlay = document.getElementById('drop-overlay')

    container.addEventListener('dragover', (e) => {
        e.preventDefault()
        overlay.classList.remove('hidden')
    })

    container.addEventListener('dragleave', () => {
        overlay.classList.add('hidden')
    })

    container.addEventListener('drop', (e) => {
        e.preventDefault()
        overlay.classList.add('hidden')
        const file = e.dataTransfer.files[0]
        if (file && file.type.startsWith('image/')) {
            processImageFile(file)
        }
    })
}

function processImageFile(file) {
    const reader = new FileReader()
    reader.onload = function (ev) {
        originalImage = new Image()
        originalImage.onload = function () {
            // Switch UI to preview mode
            document.getElementById('empty-state').classList.add('hidden')
            previewCanvas.classList.remove('hidden')
            renderPreview()
            saveToLocalStorage()
        }
        originalImage.src = ev.target.result
    }
    reader.readAsDataURL(file)
}

// Text watermark updates
function updateTextWatermark() {
    textWM.text = document.getElementById('text-input').value
    textWM.color = document.getElementById('text-color').value
    textWM.size = parseFloat(document.getElementById('text-size').value) / 100
    textWM.opacity = parseFloat(document.getElementById('text-opacity').value) / 100
    textWM.rotation = parseFloat(document.getElementById('text-rotation').value)
    renderPreview()
    saveToLocalStorage()
}

function updateTextPosition() {
    textWM.xPercent = parseFloat(document.getElementById('text-x').value) / 100
    textWM.yPercent = parseFloat(document.getElementById('text-y').value) / 100
    renderPreview()
    saveToLocalStorage()
}

function toggleTextEnabled() {
    textWM.enabled = document.getElementById('text-toggle').checked
    renderPreview()
    saveToLocalStorage()
}

function setPositionPreset(type, x, y) {
    if (type === 'text') {
        textWM.xPercent = x
        textWM.yPercent = y
        document.getElementById('text-x').value = Math.round(x * 100)
        document.getElementById('text-y').value = Math.round(y * 100)
        document.getElementById('text-x-val').textContent = Math.round(x * 100) + '%'
        document.getElementById('text-y-val').textContent = Math.round(y * 100) + '%'
    } else {
        logoWM.xPercent = x
        logoWM.yPercent = y
        document.getElementById('logo-x').value = Math.round(x * 100)
        document.getElementById('logo-y').value = Math.round(y * 100)
        document.getElementById('logo-x-val').textContent = Math.round(x * 100) + '%'
        document.getElementById('logo-y-val').textContent = Math.round(y * 100) + '%'
    }
    renderPreview()
    saveToLocalStorage()
}

// Logo watermark
function triggerLogoUpload() {
    document.getElementById('logo-upload').click()
}

function handleLogoSelect(e) {
    const file = e.target.files[0]
    if (!file) return

    const img = new Image()
    img.onload = function () {
        logoWM.logo = img
        logoWM.enabled = true

        // Show logo preview thumbnail
        const thumbCanvas = document.getElementById('logo-thumb')
        const tCtx = thumbCanvas.getContext('2d')
        const scale = Math.min(48 / img.width, 48 / img.height)
        tCtx.clearRect(0, 0, 48, 48)
        tCtx.drawImage(img, 0, 0, img.width * scale, img.height * scale)

        document.getElementById('logo-upload-area').classList.add('hidden')
        document.getElementById('logo-preview').classList.remove('hidden')
        document.getElementById('logo-controls').classList.remove('hidden')
        document.getElementById('logo-toggle').checked = true

        renderPreview()
        saveToLocalStorage()
    }
    img.src = URL.createObjectURL(file)
}

function removeLogo() {
    logoWM.logo = null
    logoWM.enabled = false
    document.getElementById('logo-preview').classList.add('hidden')
    document.getElementById('logo-controls').classList.add('hidden')
    document.getElementById('logo-upload-area').classList.remove('hidden')
    document.getElementById('logo-toggle').checked = false
    renderPreview()
    saveToLocalStorage()
}

function updateLogoWatermark() {
    logoWM.size = parseFloat(document.getElementById('logo-size').value) / 100
    logoWM.opacity = parseFloat(document.getElementById('logo-opacity').value) / 100
    logoWM.rotation = parseFloat(document.getElementById('logo-rotation').value)
    renderPreview()
    saveToLocalStorage()
}

function updateLogoPosition() {
    logoWM.xPercent = parseFloat(document.getElementById('logo-x').value) / 100
    logoWM.yPercent = parseFloat(document.getElementById('logo-y').value) / 100
    renderPreview()
    saveToLocalStorage()
}

function toggleLogoEnabled() {
    logoWM.enabled = document.getElementById('logo-toggle').checked
    renderPreview()
    saveToLocalStorage()
}

// Download high-resolution image
function downloadImage() {
    if (!originalImage) {
        alert('Please upload an image first!')
        return
    }

    const format = document.getElementById('output-format').value
    const downloadCanvas = document.createElement('canvas')
    downloadCanvas.width = originalImage.width
    downloadCanvas.height = originalImage.height
    const dCtx = downloadCanvas.getContext('2d')

    // Base image
    dCtx.drawImage(originalImage, 0, 0)

    // Watermarks at ORIGINAL resolution
    drawWatermarks(dCtx, originalImage.width, originalImage.height)

    // Export
    let mimeType = 'image/png'
    let quality = 1
    let extension = 'png'

    if (format === 'jpeg') {
        mimeType = 'image/jpeg'
        quality = 0.95
        extension = 'jpg'
    } else if (format === 'webp') {
        mimeType = 'image/webp'
        quality = 0.92
        extension = 'webp'
    }

    const dataUrl = downloadCanvas.toDataURL(mimeType, quality)
    const link = document.createElement('a')
    link.download = `watermarked-image.${extension}`
    link.href = dataUrl
    link.click()
}

// LocalStorage persistence (settings only – images are session-only)
function saveToLocalStorage() {
    const settings = {
        textWM: { ...textWM, logo: undefined }, // logo image cannot be serialized
        logoWM: { ...logoWM, logo: undefined }
    }
    localStorage.setItem('watermarkly_settings', JSON.stringify(settings))
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('watermarkly_settings')
    if (!saved) return

    try {
        const data = JSON.parse(saved)
        // Restore text
        if (data.textWM) {
            textWM = { ...textWM, ...data.textWM }
            // Restore UI controls
            document.getElementById('text-input').value = textWM.text
            document.getElementById('text-color').value = textWM.color
            document.getElementById('text-size').value = Math.round(textWM.size * 100)
            document.getElementById('text-opacity').value = Math.round(textWM.opacity * 100)
            document.getElementById('text-rotation').value = textWM.rotation
            document.getElementById('text-x').value = Math.round(textWM.xPercent * 100)
            document.getElementById('text-y').value = Math.round(textWM.yPercent * 100)
            document.getElementById('text-toggle').checked = textWM.enabled
            // Update displayed values
            document.getElementById('text-size-value').textContent = Math.round(textWM.size * 100) + '%'
            document.getElementById('text-opacity-value').textContent = Math.round(textWM.opacity * 100) + '%'
            document.getElementById('text-rotation-value').textContent = textWM.rotation + '°'
            document.getElementById('text-x-val').textContent = Math.round(textWM.xPercent * 100) + '%'
            document.getElementById('text-y-val').textContent = Math.round(textWM.yPercent * 100) + '%'
        }

        // Logo image cannot be restored from localStorage – user must re-upload
        if (data.logoWM) {
            logoWM.size = data.logoWM.size || 0.15
            logoWM.opacity = data.logoWM.opacity || 0.55
            logoWM.rotation = data.logoWM.rotation || 0
            logoWM.xPercent = data.logoWM.xPercent || 0.15
            logoWM.yPercent = data.logoWM.yPercent || 0.15
            logoWM.enabled = false // force disabled until logo re-uploaded

            document.getElementById('logo-size').value = Math.round(logoWM.size * 100)
            document.getElementById('logo-opacity').value = Math.round(logoWM.opacity * 100)
            document.getElementById('logo-rotation').value = logoWM.rotation
            document.getElementById('logo-x').value = Math.round(logoWM.xPercent * 100)
            document.getElementById('logo-y').value = Math.round(logoWM.yPercent * 100)
            document.getElementById('logo-x-val').textContent = Math.round(logoWM.xPercent * 100) + '%'
            document.getElementById('logo-y-val').textContent = Math.round(logoWM.yPercent * 100) + '%'
            document.getElementById('logo-toggle').checked = false
        }
    } catch (e) {}
}

// Reset everything
function resetAll() {
    if (!confirm('Reset all watermark settings?')) return

    // Reset text defaults
    textWM = {
        enabled: true,
        text: '© Watermarkly',
        color: '#ffffff',
        size: 0.25,
        opacity: 0.65,
        rotation: 0,
        xPercent: 0.80,
        yPercent: 0.85
    }

    // Reset logo defaults (keep logo image if present)
    const hadLogo = !!logoWM.logo
    logoWM = {
        enabled: false,
        logo: logoWM.logo, // preserve uploaded logo
        size: 0.15,
        opacity: 0.55,
        rotation: 0,
        xPercent: 0.15,
        yPercent: 0.15
    }

    // Sync UI
    document.getElementById('text-input').value = textWM.text
    document.getElementById('text-color').value = textWM.color
    document.getElementById('text-size').value = 25
    document.getElementById('text-opacity').value = 65
    document.getElementById('text-rotation').value = 0
    document.getElementById('text-x').value = 80
    document.getElementById('text-y').value = 85
    document.getElementById('text-toggle').checked = true

    if (hadLogo) {
        document.getElementById('logo-toggle').checked = false
        logoWM.enabled = false
    } else {
        document.getElementById('logo-upload-area').classList.remove('hidden')
        document.getElementById('logo-preview').classList.add('hidden')
        document.getElementById('logo-controls').classList.add('hidden')
    }

    renderPreview()
    saveToLocalStorage()
}

// Simple undo (last saved state – one step back)
let lastSavedState = null
function undoLast() {
    if (!lastSavedState) {
        alert('Nothing to undo yet!')
        return
    }
    textWM = { ...lastSavedState.textWM }
    logoWM = { ...lastSavedState.logoWM, logo: logoWM.logo } // preserve logo image
    // Re-sync UI (simplified)
    renderPreview()
    saveToLocalStorage()
    lastSavedState = null // one-step only
    alert('Last change undone')
}

// Export settings to JSON file
function exportSettings() {
    const settings = {
        textWM: { ...textWM },
        logoWM: { ...logoWM, logo: null }, // logo image not exported
        timestamp: new Date().toISOString()
    }
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'watermarkly-settings.json'
    a.click()
    URL.revokeObjectURL(url)
}

// Import settings
function importSettings() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = function (e) {
        const file = e.target.files[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = function (ev) {
            try {
                const imported = JSON.parse(ev.target.result)
                if (imported.textWM) textWM = { ...textWM, ...imported.textWM }
                if (imported.logoWM) {
                    logoWM = { ...logoWM, ...imported.logoWM, logo: logoWM.logo }
                }
                // Refresh UI
                document.getElementById('text-input').value = textWM.text || ''
                renderPreview()
                saveToLocalStorage()
                alert('✅ Settings imported successfully!')
            } catch (err) {
                alert('Invalid settings file')
            }
        }
        reader.readAsText(file)
    }
    input.click()
}

// Main app bootstrap
function initializeApp() {
    previewCanvas = document.getElementById('preview-canvas')
    ctx = previewCanvas.getContext('2d', { alpha: true })

    // Tailwind
    initTailwind()

    // Load saved settings
    loadFromLocalStorage()

    // Enable drag & drop
    enableDragDrop()

    // Keyboard shortcut hint
    console.log('%c✅ Watermarkly ready! Press "R" to reset.', 'color:#a78bfa; font-family:monospace')

    // Demo mode: if no image, keep empty state visible
    console.log('Watermarkly initialized – fully client-side, high-performance, professional UI.')
}

// Start the application
window.onload = initializeApp