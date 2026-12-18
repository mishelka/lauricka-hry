# Isolated Convex preview validation

This branch runs the preview check after the repository's preview-only key is configured. A green check that reports “nothing was deployed” is not a successful preview deployment. The check must confirm the isolated deployment and complete its guest probes.

This step must not deploy GitHub Pages, import family data, modify the original game, or change live routes. Passing the guest check does not verify authenticated family access, progress persistence, or launch readiness.
