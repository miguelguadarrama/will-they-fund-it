# Contributing

Thanks for helping. Bug fixes, clearer wording, better translations and corrections to fund rules are all welcome.

- **Found a problem?** [Open an issue](https://github.com/miguelguadarrama/will-they-fund-it/issues). For a fund rule, include a link to the fund's own page.
- **Work for a fund that should be listed?** Use the [form on the site](https://willthey.fund/add-fund). You don't need to write any code.
- **Planning a larger change?** Open an issue first, so you don't spend time on something that may not fit.

Issues and pull requests are public. Leave out passwords, keys, personal details and real proposal text.

## Make a change

All changes reach `main` through a pull request. Nobody can push to it directly, including the maintainer.

1. **Fork the repository**, then clone your fork and create a branch. You need Node.js 24 or later and pnpm 12.30.1.

   ```bash
   git clone https://github.com/<your-username>/will-they-fund-it.git
   cd will-they-fund-it
   git switch -c fix/short-name
   pnpm install --frozen-lockfile
   ```

2. **Make your change.** Keep it to one purpose. To run the app, follow [Run it](README.md#run-it) in the README. You need Docker and the AWS CLI, but no AWS account.

3. **Run the checks.** These don't need Docker or AWS, and all three must pass.

   ```bash
   pnpm lint
   pnpm typecheck
   pnpm test
   ```

   Some changes need one more check. The README explains how to set each one up.

   | If you changed | Also run |
   | --- | --- |
   | Pages, components, styles or translations | `pnpm test:a11y` |
   | The database or fund data | `pnpm test:amplify` |
   | Dependencies or build settings | `pnpm build` |

   If you can't run one of these, open the pull request anyway and say so.

4. **Commit** with a message in the form `type(feature): small description`. For example, `fix(upload): show an error for empty PDFs`. Use `feat`, `fix`, `docs`, `chore`, `refactor` or `test` as the type.

   Your commit email will be public. To keep yours private, use the [no-reply address GitHub gives you](https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address).

5. **Push the branch to your fork and open a pull request** against `main` in this repository.

   ```bash
   git push -u origin fix/short-name
   ```

   Use the same form for the title as for commit messages. In the description, say what changes and why, and which checks you ran. Add screenshots if the change is visible.

## What happens next

GitHub runs `pnpm lint`, `pnpm typecheck` and `pnpm test` on every pull request, and they must pass before it can be merged. If this is your first contribution, the maintainer has to approve that run before it starts.

The maintainer reviews every outside pull request and may ask for changes. Push further commits to the same branch and the pull request updates itself. Every review comment has to be resolved before merging.

Only the maintainer can merge, usually as a single commit. The maintainer's own pull requests merge automatically once the checks pass. Your change reaches the live site with the next [release](README.md#release-a-new-version), so it may not appear there straight away.

## Changing funds or translations

- **Fund rules** need a link to the published page they come from. Add a new migration and leave existing ones unchanged. See [Add or update a fund](README.md#add-or-update-a-fund).
- **Text in the app** exists in six languages. If you change the English, update the others too, or say in the pull request which ones still need translating. See [Languages and accessibility](README.md#languages-and-accessibility).

## License

By contributing, you agree that your work is available under the project's [MIT License](LICENSE).
