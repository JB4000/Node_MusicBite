export function parseTimecode(value) {
    const match = value.trim().match(/^(\d+):([0-5]\d)(?:[.,](\d{0,3}))?$/);

    if (!match) {
        return null;
    }

    const [, minutes, seconds, fraction = ''] = match;

    const total = Number(minutes) * 60000
        + Number(seconds) * 1000
        + Number(fraction.padEnd(3, '0'));

    return Number.isSafeInteger(total) ? total : null;
}
