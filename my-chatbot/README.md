# AI Chatbot

A modern AI chatbot built with Next.js, React, and Google Gemini AI.

## Features

- Beautiful gradient UI with dark mode support
- Real-time chat interface with Google Gemini AI
- Smooth animations and responsive design
- Built with Next.js 16, React 19, and Tailwind CSS 4

## Getting Started

### Prerequisites

1. Get a Google Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

2. Create a `.env.local` file in the project root:

```bash
cp .env.example .env.local
```

3. Add your API key to `.env.local`:

```
GEMINI_API_KEY=your_api_key_here
```

### Installation

```bash
npm install
```

### Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Build

```bash
npm run build
npm start
```

## Project Structure

- `app/page.tsx` - Main chat interface component
- `app/api/chat/route.ts` - API route for handling chat requests
- `app/layout.tsx` - Root layout with fonts
- `app/globals.css` - Global styles with Tailwind CSS

## Tech Stack

- [Next.js 16](https://nextjs.org) - React framework
- [React 19](https://react.dev) - UI library
- [Tailwind CSS 4](https://tailwindcss.com) - Styling
- [Google Generative AI](https://ai.google.dev) - AI API
- [TypeScript](https://typescriptlang.org) - Type safety

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Google AI Documentation](https://ai.google.dev/docs)
