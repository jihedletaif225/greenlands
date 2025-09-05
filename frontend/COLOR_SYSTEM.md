# GreenLands Color System

## 🎨 Dynamic Color System

GreenLands uses a **dynamic color system** that allows users to switch between different themes:
- **Gold** (default)
- **Green** (eco-friendly theme)
- **Red** (alternative theme)

## 📋 How It Works

The color system is managed by `use-color-store.ts` and automatically applies the selected theme to CSS variables.

### Current Default: Green Theme
- **Primary:** `#10b981` (HSL: 142.1 76.2% 36.3%)
- **Primary Foreground:** `#f0fdf4` (HSL: 355.7 100% 97.3%)

## 🛠️ How to Use

### 1. Standard CSS Variables (Recommended)
```css
/* Background */
background-color: hsl(var(--primary));

/* Text */
color: hsl(var(--primary));

/* Border */
border-color: hsl(var(--primary));
```

### 2. Tailwind Classes
```html
<!-- Use standard Tailwind classes -->
<div class="bg-primary text-primary-foreground">Primary background</div>
<div class="text-primary hover:text-primary/80">Primary text with hover</div>
<div class="border-primary">Primary border</div>

<!-- Hover States -->
<button class="bg-primary hover:bg-primary/90 text-primary-foreground">
  Primary Button
</button>
```

### 3. Focus States
```html
<input class="focus:ring-primary focus:border-primary">
```

## 🎯 Best Practices

1. **Always use `--primary` CSS variable** for consistency
2. **Use Tailwind's `bg-primary`, `text-primary` classes**
3. **Test all three themes** (Gold, Green, Red)
4. **Ensure proper contrast ratios** for accessibility

## 🔄 Theme Switching

Users can switch themes using the theme switcher in the header:
- **Gold:** `#facc15` - Professional and premium
- **Green:** `#10b981` - Eco-friendly and natural
- **Red:** `#ef4444` - Bold and attention-grabbing

## 📱 Usage Examples

### Buttons
```html
<button class="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded">
  Primary Button
</button>
```

### Links
```html
<a href="#" class="text-primary hover:text-primary/80">
  Themed Link
</a>
```

### Cards
```html
<div class="bg-card text-card-foreground border border-border">
  Themed Card
</div>
```

## 🎨 Theme Colors

### Green Theme (Current Default)
- **Primary:** `#10b981` - Growth, nature, sustainability
- **Perfect for:** Eco-friendly e-commerce platform

### Gold Theme
- **Primary:** `#facc15` - Premium, luxury, success
- **Perfect for:** High-end products

### Red Theme
- **Primary:** `#ef4444` - Energy, urgency, passion
- **Perfect for:** Sales, promotions, alerts

## 🔧 Technical Details

The color system uses:
- **Zustand** for state management
- **CSS Custom Properties** for theming
- **Persistent storage** to remember user preference
- **Automatic updates** when theme changes

This ensures consistent theming across your entire application!