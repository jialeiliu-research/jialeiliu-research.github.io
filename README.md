# Jialei Liu

Personal website: https://jialeiliu-research.github.io/

A bilingual static site built with HTML, CSS and JavaScript. GitHub Actions generates Chinese and English full-website PDFs and publishes only site/. Browsing the website requires no runtime server, analytics, or external font services.

The portrait was reviewed and stripped of image metadata before publication. Generated PDFs, private source notes and development artifacts are excluded from source control. Only the reviewed public website content and images are used for PDF downloads.

Research descriptions distinguish ongoing investigations from established results.

The hero includes a one-click Download website PDF action. The current website language selects the Chinese or English file; no print dialog opens. The entire homepage is printed to A4 on every deployment, with all details expanded and the portrait, project images, experience, projects, research, education and contact content preserved. There is no separate resume page or duplicated resume content. Pagination is automatic. Download/navigation controls are omitted from the PDF. Internal links point to the public website rather than the private build server. A source/image/PDF hash manifest is generated alongside the files.

To generate PDFs locally, use Node.js 24 and run:

    npm ci
    npx playwright install chromium
    npm run build:pdf

An existing Chrome executable can be selected with CHROME_PATH. Generated files are in site/assets/pdf/ and are ignored by Git. Serve site/ over local HTTP to preview direct downloads. The Pages workflow installs Chromium and CJK fonts, generates both PDFs, and validates content, source hashes and public links before deployment; a failed PDF check prevents publication.

Project previews use public synthetic examples: SelfOS's packaged interface with invented data, Agent Team Manager's script-generated task diagram, and source excerpts from InboxButler's built-in offline demo. No private conversations, real mailbox captures, or live model results are shown. Images and source hashes are listed in site/assets/project-previews.json.
