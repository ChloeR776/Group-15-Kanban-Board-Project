const CONTEXT_TEMPLATE = [
    'Background:',
    'Constraints:',
    'Tried so far:',
    'Outcome:',
    'Pick up:'
].join('\n\n') + '\n'

function isUnchangedTemplate(context: string): boolean {
    return context.trim() === CONTEXT_TEMPLATE.trim()
}

export {CONTEXT_TEMPLATE, isUnchangedTemplate}
