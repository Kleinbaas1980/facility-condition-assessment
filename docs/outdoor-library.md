# Billboard and bus-stop component library

The supplied 81-item library is included as checklist definitions, with no seeded projects, findings or prices.

## Use

- Start a project, choose the standard assessment structure, then choose Building, Billboard or Bus stop in Assessment template. Outdoor checklists include shared and asset-specific items assigned to the relevant professions.
- Existing projects can add Billboard or Bus stop functional areas. The selected profession receives its relevant checklist items; all outdoor components can also be selected through the existing element/component controls.
- In Platform rate library, filter to Billboard or Bus stop, select a component and a work option, complete the resource build-up, and save. The assessor then selects the approved rate and enters quantity.

Work options: Repair, Replacement, Routine maintenance, Preventative maintenance, Refurbishment, New installation. Building defaults retain their five existing work options.

All outdoor rates start pending with their supplied unit. They are excluded from monetary totals until priced; no generic building rates are substituted. New installation is classified as Capex in maintenance reporting. Existing quantities and applied rate snapshots are preserved.

Shared site establishment, lifting, professional services, drawings and electrical items are reusable in either asset type. Council and sign-off entries are costing items; recording a cost does not establish that approval has been obtained.

## Release

Deploy both client and Express server together: server validation now accepts New installation and resolves the outdoor library for assessor pricing. No database migration or additional environment key is needed. Existing JWT/cookie and QS/admin permissions apply.
