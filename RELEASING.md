# Releasing

1. On an up-to-date `master` with a clean working tree, bump the version:

   ```sh
   npm version major # or minor, patch
   ```

   This runs the linters and the tests, commits `chore: release <version>` with a `v<version>` tag, and pushes both to `origin`.

2. The tag push starts the [publish](.github/workflows/publish.yaml) workflow. Approve its deployment to the `npm` environment in the workflow run.

3. When the workflow has staged the package, publish it with 2FA:

   ```sh
   npm stage list key-input-elements
   npm stage approve <stage-id>
   ```

4. Create the GitHub release. Write the breaking changes at the top of the generated notes for a major version.

   ```sh
   gh release create v<version> --generate-notes
   ```

A version with a prerelease part, such as `3.1.0-beta.1`, is published with the `next` dist-tag instead of `latest`.
