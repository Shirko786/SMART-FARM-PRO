# SMART FARM PRO — Accounting Core

This is the first isolated accounting foundation for the app. The user interface is intended to stay simple while this core enforces double-entry bookkeeping.

## Rules
- Store money as integer minor units to avoid floating-point rounding errors.
- Every journal balances by transaction currency and by the farm's base currency.
- Preserve an exchange-rate snapshot on each journal; never recalculate historical transactions using today's rate.
- Tag animal-related lines with an animal ID so each animal has its own ledger.
- Correct mistakes by posting a reversing journal and a corrected journal; do not silently edit posted history.
- Each farm must have a separate ledger/tenant boundary in the eventual database.

## Current scope
The core validates and summarizes journals. It is not yet connected to the existing screens, persistent database, payment gateway, tax rules, or country-specific accounting configuration. Those require subsequent integration and testing.
