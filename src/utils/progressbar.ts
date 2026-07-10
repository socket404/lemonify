export const progressbar = function (player: any): string {
    let size = 15;
    let line = "━";
    let slider = "●";

    if (!player.queue || !player.queue.current) return `[${slider}${line.repeat(size - 1)}]`;

    let current = typeof player.position === "number" ? player.position : 0;
    let total = typeof player.queue.current.duration === "number" ? player.queue.current.duration : (player.queue.current.length || 0);

    if (total <= 0 || isNaN(total) || isNaN(current)) {
        return `[${slider}${line.repeat(size - 1)}]`;
    }

    let progress = Math.min(Math.max(current / total, 0), 1);
    let progressLength = Math.round(size * progress);

    let before = line.repeat(Math.max(0, progressLength - 1));
    let after = line.repeat(Math.max(0, size - progressLength));

    return `[${before}${slider}${after}]`;
};


