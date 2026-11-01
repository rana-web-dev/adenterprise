This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Image uploads

Product, category, and homepage slider images are uploaded to ImgBB. Set the server-only `IMGBB_API_KEY` environment variable in `.env.local` for local development and in the deployment environment for production. Do not expose this key with a `NEXT_PUBLIC_` prefix.

Product videos continue to use the configured AWS S3 bucket. Removing an image from a product removes its product reference; it does not delete the remote ImgBB copy or legacy S3 object.

To remove legacy S3 image references after switching to ImgBB, open the Products dashboard and choose **Clear old S3 images**. The action requires an admin session, asks for confirmation, clears only legacy S3 image references, and preserves ImgBB images. It does not delete files from S3.

## Admin login

The first admin account is created the first time valid bootstrap credentials are used to sign in while the MongoDB `admin` collection is empty. Set the server-only `ADMIN_USERNAME` and `ADMIN_PASSWORD` environment variables in `.env.local` for local development and in the deployment environment for production. These values must match the username and password entered on the admin login page. Once the account exists, sign in with the credentials stored in MongoDB; changing the environment variables does not reset an existing account.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
"# adenterprise" 
"# adenterprise" 
