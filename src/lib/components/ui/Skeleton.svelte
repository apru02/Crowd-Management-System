<script lang="ts">
  let { class: className = '' }: { class?: string } = $props()
</script>

<div class={['skeleton rounded-sm bg-surface-sunken', className]} aria-hidden="true"></div>

<style>
  .skeleton {
    background-image: linear-gradient(90deg, transparent, color-mix(in oklab, var(--color-fg) 5%, transparent), transparent);
    background-size: 200% 100%;
    animation: shimmer 1.4s ease-in-out infinite;
  }
  @keyframes shimmer {
    from {
      background-position: 150% 0;
    }
    to {
      background-position: -50% 0;
    }
  }
</style>
