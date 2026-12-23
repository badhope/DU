<template>
  <div class="site-shell">
    <CelestialBackdrop />
    <SiteHeader />
    <main class="site-main">
      <slot />
    </main>
    <SiteFooter />
    <MobileNav />
  </div>
</template>