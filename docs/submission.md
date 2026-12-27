# Will They Fund It? Helping communities find their way to funding

Having worked with United Nations organizations and global financing institutions, I’ve come to realize that one of the greatest challenges is making sure funding opportunities reach the communities that need them most.

That’s what I had in mind when I built [Will They Fund It?](https://willthey.fund). A community group may already know what they want to do, why it matters and how they’ll make it last. What they may not know is where to begin looking for support. I believe a few sentences describing their idea should be enough to take that first step.

## Where do you begin?

There are international funds that offer grants to countries and organizations working on climate resilience, food security and access to water. I wanted to make those funds easier to discover, especially for people who have never applied for international financing.

*How do you search for a fund when you don’t know it exists?*

Even after you find one, it can take hours of reading to work out whether your idea fits its priorities. And for a small organization, the person doing that research may be the same person responsible for carrying out the project. I’d love to give them some of that time back.

I built **Will They Fund It?** for the **Social Good** category of the AWS Amplify Your Ideas competition. It’s free to use, and you don’t need an account.

## What I wanted people to take away

You can describe your idea in your own words or upload a draft you’ve already written. The app summarizes what you want to do, where you’ll do it, who would benefit and what kind of organization you represent. You can correct those details and see how your idea fits each fund’s priorities.

I started with six international funds and programs. Over time, I hope to expand the directory so more communities can discover opportunities that fit their needs.

As I worked through each fund’s investment criteria, something clicked for me. **An idea can be a good fit for a fund even when the organization behind it can’t apply directly.**

That distinction shaped how I designed the results. If a fund requires an accredited partner to submit a proposal, I wanted people to know that early enough to start a conversation with a potential partner. I also wanted them to understand when they could approach a fund directly, when a call had closed and when they needed more information.

Each result explains which criteria the idea appears to meet and what remains unclear. It also links to the published guidance so you can check the details for yourself. The directory reflects the information available when each entry was last reviewed. Calls and local requirements can change.

I built this independently. The app offers an initial check, and each fund makes its own eligibility and funding decisions.

## How I built it

I wanted people to be able to describe their work in the language they use every day. Amazon Nova 2 Lite on Amazon Bedrock turns that description into an editable summary. I tested the live app with ideas written in English and Spanish.

The checker and fund directory are available in Arabic, Chinese, English, French, Russian and Spanish. Next.js builds each language version ahead of time, so reading the site in another language requires no extra AI calls.

I also wanted to be able to explain every result. Once the summary is ready, [a set of rules](https://github.com/miguelguadarrama/will-they-fund-it/blob/main/lib/check.ts) compares the project’s themes, country and applicant type with each fund’s criteria. That means I can trace a result back to the rule behind it and update the rule when the guidance changes.

I built the app with Next.js and TypeScript and deployed it on AWS Amplify Gen 3. The Amplify skill in the Agent Toolkit for AWS helped me [review how the app handles database access](https://github.com/miguelguadarrama/will-they-fund-it/blob/main/docs/amplify.md). I kept published fund listings open for anyone to read and moved the work of recording new listing requests and tracking daily AI usage to the server.

## A tip for other builders

If you’re building a tool that recommends something, test what happens when none of the options fit. I included that possibility in my [automated tests](https://github.com/miguelguadarrama/will-they-fund-it/blob/main/tests/samples.test.ts). Then read the answer from the perspective of someone who cares deeply about the idea they just shared. A project can fall outside the scope of every fund in the directory and still be well worth pursuing.

## What it costs to run

[Amplify Basic](https://aws.amazon.com/amplify/pricing/) covers hosting and the database for $0 a month within its allowances. Amazon Bedrock is billed separately. At [AWS’s published Nova 2 Lite rates](https://aws.amazon.com/blogs/big-data/build-rag-ready-indexes-from-amazon-s3-with-amazon-opensearch-intelligent-ingestion/), I estimate that 1,000 summaries would cost about **$0.55** in model usage, assuming an average of 1,000 input tokens and 100 output tokens per request.

To keep the app free for visitors, I limit AI requests to 200 attempts a day per environment. If the limit is reached or the model is unavailable, the browser uses keywords in the selected language to suggest a summary. People can still edit the details and finish their check.

## What comes next

One result in the app reads *“Could fit with a partner.”* As I built the checker, I realized how much work those five words still leave to the person reading them. Finding the right partner can be one of the biggest challenges for communities seeking financing.

My next step would be to speak directly with the funds and programs listed in the directory. I’d like to learn how they connect communities with partners and explore whether they could share up-to-date partner information through APIs.

In the next version, I’d like that same result to show which organizations meet the fund’s requirements, where they work, what kinds of projects they support and how to contact them.

My hope is that someone can start with a few sentences about their idea and leave knowing which fund to explore and who to reach out to first.

[Try Will They Fund It?](https://willthey.fund) · [Explore the code on GitHub](https://github.com/miguelguadarrama/will-they-fund-it) · [Watch the demo](REPLACE_WITH_PUBLIC_DEMO_URL)

#social-good
