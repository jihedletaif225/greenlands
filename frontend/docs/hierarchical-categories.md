# Hierarchical Categories API Documentation

## Overview

The category system now supports hierarchical (parent-child) relationships, allowing you to create category trees like:

```
Electronics
├── Computers
│   ├── Laptops
│   └── Desktops
├── Phones
│   ├── Smartphones
│   └── Accessories
└── Audio
    ├── Headphones
    └── Speakers
```

## API Endpoints

### 1. Get All Categories
```
GET /api/products/categories/
```

**Query Parameters:**
- `parent_only=true` - Return only parent categories
- `parent_id=<id>` - Return only children of a specific parent

**Response:**
```json
[
  {
    "id": 1,
    "name": "Electronics",
    "slug": "electronics",
    "image_url": "https://...",
    "parent": null,
    "children": [
      {
        "id": 2,
        "name": "Computers",
        "slug": "computers",
        "parent": {
          "id": 1,
          "name": "Electronics",
          "slug": "electronics"
        },
        "children": [],
        "is_parent": false,
        "is_child": true
      }
    ],
    "is_parent": true,
    "is_child": false
  }
]
```

### 2. Get Category Tree (Hierarchical)
```
GET /api/products/categories/tree/
```

Returns only parent categories with their nested children.

### 3. Get Category Details
```
GET /api/products/categories/{slug}/
```

**Response:**
```json
{
  "id": 2,
  "name": "Computers",
  "slug": "computers",
  "image_url": "https://...",
  "parent": {
    "id": 1,
    "name": "Electronics",
    "slug": "electronics"
  },
  "children": [
    {
      "id": 3,
      "name": "Laptops",
      "slug": "laptops",
      "children": [],
      "is_parent": false,
      "is_child": true
    }
  ],
  "is_parent": true,
  "is_child": true,
  "breadcrumbs": [
    {
      "id": 1,
      "name": "Electronics",
      "slug": "electronics"
    },
    {
      "id": 2,
      "name": "Computers",
      "slug": "computers"
    }
  ]
}
```

### 4. Get Products by Category (Including Descendants)
```
GET /api/products/?category=electronics
```

This will return products from "Electronics" AND all its subcategories (Computers, Phones, Audio, etc.).

### 5. Get Products by Parent Category Only
```
GET /api/products/?category__parent__slug=electronics
```

This will return products ONLY from direct children of "Electronics" (not from grandchildren).

## Frontend Usage Examples

### Fetching Categories
```typescript
import { getCategories, getCategoryTree } from '@/lib/actions';

// Get all categories (flat list)
const allCategories = await getCategories();

// Get hierarchical tree
const categoryTree = await getCategoryTree();
// Returns hierarchical structure
```

### Fetching Products with Category Filtering
```typescript
import { getProductsByCategory } from '@/lib/actions/product.actions';

// Get all products from Electronics category and all subcategories
const products = await getProductsByCategory('electronics', {
  page: 1,
  limit: 20,
  min_price: 100,
  max_price: 1000
});
```

### Building Breadcrumbs
```typescript
import { getCategoryPath } from '@/lib/utils';

const category = await getCategoryBySlug('laptops');
const breadcrumbs = getCategoryPath(category);
// Returns: [Electronics, Computers, Laptops]
```

### Flattening Category Tree
```typescript
import { flattenCategoryTree } from '@/lib/utils';

const categoryTree = await getCategoryTree();
const allCategories = flattenCategoryTree(categoryTree);
// Returns flat array of all categories
```

## Utility Functions

### `getCategoryPath(category: Category): CategoryBreadcrumb[]`
Returns the full breadcrumb path from root to the current category.

### `flattenCategoryTree(categories: Category[]): Category[]`
Converts hierarchical structure to flat array.

### `getCategoryDescendants(category: Category): Category[]`
Returns all descendant categories (including the category itself).

### `findCategoryBySlug(categories: Category[], slug: string): Category | null`
Finds a category by slug in a hierarchical structure.

### `getParentCategories(categories: Category[]): Category[]`
Returns only parent categories (categories without parents).

### `getChildCategories(categories: Category[]): Category[]`
Returns only child categories (categories with parents).

## Migration Notes

1. **Database Migration Required**: Run `python manage.py makemigrations products` and `python manage.py migrate`
2. **Existing Categories**: Existing categories will have `parent=null` (they become root categories)
3. **Unique Constraints**: Category names are now unique within the same parent (not globally unique)
4. **API Backward Compatibility**: Existing category endpoints still work, but now return additional fields

## Best Practices

1. **Use Category Tree for Navigation**: Use `/categories/tree/` for building navigation menus
2. **Use Breadcrumbs for UX**: Always show breadcrumbs on category pages
3. **Filter Products Intelligently**: Use category filtering to include all subcategories when appropriate
4. **Cache Category Data**: Category structure doesn't change often, so cache it
5. **Handle Empty States**: Always handle cases where categories have no children or products 