# Design System & Style Guide

## Overview
This application follows a modern, clean design aesthetic inspired by Material Design and Apple's Human Interface Guidelines. It uses a consistent color palette, typography, and spacing system to ensure a cohesive user experience.

## Core Principles
1.  **Clarity**: Content is legible, and hierarchy is established through typography and spacing.
2.  **Consistency**: Reusable components ensure a uniform look and feel across the application.
3.  **Feedback**: Interactive elements provide visual feedback (hover, active states).
4.  **Modern Aesthetics**: Usage of whitespace, rounded corners (`rounded-xl`, `rounded-2xl`), and subtle shadows (`shadow-sm`, `shadow-md`).

## Color Palette
The application primarily uses the Tailwind CSS default color palette with a focus on:
-   **Primary**: Green (`bg-green-600`, `text-green-600`) - representing finance and growth.
-   **Secondary**: Gray (`bg-gray-50`, `text-gray-600`) - for backgrounds and secondary text.
-   **Danger**: Red (`text-red-600`) - for expenses and destructive actions.
-   **Success**: Green (`text-green-600`) - for positive indicators.

## Typography
-   **Font Family**: 'Inter', system-ui, sans-serif.
-   **Weights**: 
    -   Regular (400) for body text.
    -   Medium (500) for labels and navigation.
    -   Semibold (600) for headings and emphasis.
    -   Bold (700) for major statistics.

## Components

### Modal (`src/components/ui/Modal.tsx`)
A unified modal component that handles:
-   Backdrop blur (`backdrop-blur-sm`).
-   Centered positioning.
-   Animation (fade in/up).
-   Consistent header and footer.

### Card (`src/components/ui/Card.tsx`)
The fundamental building block for content:
-   White background.
-   Rounded corners (`rounded-2xl`).
-   Subtle border and shadow.

### Button (`src/components/ui/Button.tsx`)
Standardized buttons with variants:
-   `primary`: Solid green background.
-   `secondary`: White background with border.
-   `ghost`: Transparent background, hover effect.
-   `danger`: Red styling for destructive actions.

### Input/Select (`src/components/ui/Input.tsx`, `src/components/ui/Select.tsx`)
Form elements with:
-   Consistent padding and height.
-   Focus rings (`ring-2 ring-green-500/20`).
-   Error states.

## Layout
-   **Mobile-First**: Designed to work well on mobile devices.
-   **Bottom Navigation**: Glassmorphism effect with active state indicators.
-   **Header**: Sticky header with blur effect for context maintenance.

## Accessibility
-   Semantic HTML tags (`<nav>`, `<main>`, `<header>`).
-   Focus states for keyboard navigation.
-   Appropriate contrast ratios.
