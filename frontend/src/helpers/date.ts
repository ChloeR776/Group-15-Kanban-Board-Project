function formatDateShort(date: string): string {
    const dateToFormat = new Date(date + 'T00:00:00')
    return dateToFormat.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})
}

function formatDateLong(date: string): string {
    const dateToFormat = new Date(date)
    return dateToFormat.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'})
}

export {formatDateShort, formatDateLong}