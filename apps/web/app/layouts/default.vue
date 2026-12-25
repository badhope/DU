<template>
  <div class="site-shell">
    <CelestialBackdrop />
    <SiteHeader />
    <main class="site-main">
      <ChannelBar />
      <slot />
    </main>
    <SiteFooter />
    <MobileNav />
    <MobileDrawer />
    <CommandPalette />
  </div>
</template>