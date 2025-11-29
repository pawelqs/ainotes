# ainotes

[![Project Status: MVP Development](https://img.shields.io/badge/status-in--progress-yellow.svg)](https://github.com/ainotes/ainotes)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

An innovative web application for technical users who prefer creating and editing notes through voice interaction with an advanced AI assistant.

## Table of Contents

- [Project Description](#project-description)
- [Tech Stack](#tech-stack)
- [Getting Started Locally](#getting-started-locally)
- [Available Scripts](#available-scripts)
- [Testing](#testing)
- [Project Scope](#project-scope)
- [Project Status](#project-status)
- [License](#license)

## Project Description

**ainotes** is designed to streamline the note-taking process by minimizing the need for manual typing. It allows users to seamlessly transform spoken commands into edited text, using Large Language Models via OpenRouter for flexible language model selection. The core idea is to let users focus on their thoughts and ideas while the AI handles the text manipulation. The current MVP focuses on essential editing features, note management, and simple configuration, with an emphasis on speed and interaction efficiency.

## Tech Stack

The project is built with a modern, performance-oriented tech stack:

| Category              | Technology                                                              |
| --------------------- | ----------------------------------------------------------------------- |
| **Frontend**          | [Astro 5](https://astro.build/), [React 19](https://react.dev/), [TypeScript 5](https://www.typescriptlang.org/), [Tailwind CSS 4](https://tailwindcss.com/), [Shadcn/ui](https://ui.shadcn.com/) |
| **Backend & Auth**    | [Supabase](https://supabase.com/) (PostgreSQL, BaaS SDK, Authentication)  |
| **AI Integration**    | [OpenRouter.ai](https://openrouter.ai/)                                 |
| **Testing**           | [Vitest](https://vitest.dev/), [Playwright](https://playwright.dev/), [Testing Library](https://testing-library.com/), [MSW](https://mswjs.io/) |
| **CI/CD & Hosting**   | [GitHub Actions](https://github.com/features/actions), Docker           |
| **Node.js Version**   | `22.19.0`                                                               |

## Getting Started Locally

To set up and run the project on your local machine, follow these steps:

### Prerequisites

- **Node.js**: Version `22.19.0`. We recommend using a version manager like [nvm](https://github.com/nvm-sh/nvm).
  ```sh
  nvm use
  ```
- **npm**: Should be installed with Node.js.

### Installation & Setup

1.  **Clone the repository:**
    ```sh
    git clone https://github.com/your-username/ainotes.git
    cd ainotes
    ```

2.  **Install dependencies:**
    ```sh
    npm install
    ```

3.  **Set up environment variables:**
    Create a `.env` file in the root of the project and add the necessary environment variables for services like Supabase and OpenAI.
    ```env
    # Supabase Configuration
    PUBLIC_SUPABASE_URL="your-supabase-project-url"
    PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"
    
    # OpenAI API Key (for audio transcription)
    OPENAI_API_KEY="your-openai-api-key"
    
    # OpenRouter API Key (for AI chat and editing)
    OPENROUTER_API_KEY="your-openrouter-api-key"
    ```

4.  **Run the development server:**
    ```sh
    npm run dev
    ```
    The application will be available at `http://localhost:3000`.

## Available Scripts

The `package.json` includes the following scripts for development and maintenance:

- `npm run dev`: Starts the Astro development server with hot-reloading.
- `npm run build`: Builds the application for production.
- `npm run preview`: Serves the production build locally for previewing.
- `npm run lint`: Lints the codebase using ESLint to find and report issues.
- `npm run lint:fix`: Lints the codebase and automatically fixes fixable issues.
- `npm run format`: Formats all files using Prettier to ensure consistent code style.
- `npm test`: Runs unit and integration tests using Vitest.
- `npm run test:ui`: Opens the Vitest UI for interactive test running.
- `npm run test:coverage`: Runs tests with coverage reporting.
- `npm run test:e2e`: Runs end-to-end tests using Playwright.

## Testing

The project follows a comprehensive testing strategy to ensure code quality and reliability:

### Testing Strategy

- **Static Analysis**: TypeScript for type checking, ESLint for code standards, Zod for schema validation
- **Unit Tests**: Testing isolated logic in services, utilities, schemas, and hooks using Vitest
- **Integration Tests**: Verifying module interactions (React components with API, API with services) using MSW for HTTP mocking
- **End-to-End Tests**: Full user flow validation using Playwright for critical paths like authentication and note management

### Test Coverage Goals

- **Unit Tests**: >70% coverage for business logic in `src/lib/services`
- **CI/CD**: 100% of tests must pass before merging
- **Critical Bugs**: Zero open critical or high-priority bugs

### Test Environment

- **Local Development**: Run on developer machines with local or dev Supabase instance
- **CI Pipeline**: Automated testing in GitHub Actions on every Pull Request
- **Mocking Strategy**: Supabase client mocked in unit tests, OpenRouter fully mocked to avoid API costs

### Key Test Scenarios

#### Authentication
- User registration with validation
- Login/logout flow and session management
- Protected route access control via middleware

#### Note Management
- CRUD operations (Create, Read, Update, Delete)
- Note list filtering per user
- Auto-save functionality

#### AI Integration
- Chat message handling and streaming responses
- AI tool execution (note summarization, creation)
- Error handling for API failures

## Project Scope

### Key Features (MVP)

- **User Authentication**: Secure login mechanism for users.
- **Voice-First Interaction**: Activate the microphone to issue commands to the AI assistant.
- **Dual Interaction Modes**: Supports both AI-driven commands and direct dictation.
- **Full Note Context**: The AI assistant has the full context of the active note for precise edits.
- **Note Management**: Create new notes and permanently delete existing ones.
- **Dynamic Note Titles**: The title of a note is automatically derived from the first H1 header.
- **Clipboard Integration**: Easily copy the entire content of the active note.
- **Undo AI Actions**: Revert the last editing operation performed by the AI.
- **AI Configuration**: Change the AI model and temperature using voice commands or a manual interface.
- **Chat Interface**: View text-based responses from the assistant in a dedicated chat panel.

### Out of Scope (for MVP)

- Advanced UI customization.
- Rendering of Markdown content to styled HTML.
- Social features like note sharing or real-time collaboration.
- Note archiving (only permanent deletion is available).
- Onboarding tutorials for new users.
- Version history for notes, beyond undoing the last AI action.
- BYOK - Allowing users to use their own OpenRouter API keys.

## Project Status

This project is currently in the **MVP development phase**. It is under active development, and features are being implemented based on the defined project scope.

## License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for more details.
