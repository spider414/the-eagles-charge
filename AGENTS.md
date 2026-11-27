# Architecture rules

- Business invoice previews read the selected invoice from the existing loaded list by ID; this avoids extra requests and keeps payment status current after list refreshes.