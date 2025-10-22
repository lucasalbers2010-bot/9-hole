import { createRoot } from "react-dom/client";
import { ThemeProvider } from "next-themes";
import App from "./App.tsx";
import "./index.css";
import { reportWebVitals, sendToAnalytics } from "./utils/webVitals";
import { AudioProvider } from "./hooks/useMobileAudio";
import { qaValidator } from "./utils/QAValidator";
import { performanceBudget } from "./utils/PerformanceBudget";

createRoot(document.getElementById("root")!).render(
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
    <AudioProvider>
      <App />
    </AudioProvider>
  </ThemeProvider>
);

// Register Service Worker for PWA capability
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('[SW] Service Worker registered:', registration);
        
        // Check for updates periodically
        setInterval(() => {
          registration.update();
        }, 60000); // Check every minute
      })
      .catch((error) => {
        console.error('[SW] Service Worker registration failed:', error);
      });
  });
}

// Monitor Web Vitals in production
if (import.meta.env.PROD) {
  reportWebVitals((metric) => {
    sendToAnalytics(metric, { debug: false });
  });
} else {
  // In development, log metrics to console
  reportWebVitals((metric) => {
    console.log(`[Web Vitals] ${metric.name}:`, {
      value: `${metric.value.toFixed(2)}${metric.name === 'CLS' ? '' : 'ms'}`,
      rating: metric.rating,
    });
  });
}

// Development QA validation (runs only in dev mode)
if (import.meta.env.DEV) {
  // Run comprehensive QA validation after app loads
  setTimeout(() => {
    // Use requestIdleCallback to avoid blocking main thread
    const idleCallback = (window as any).requestIdleCallback || ((cb: any) => setTimeout(cb, 1));
    
    idleCallback(async () => {
      console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('🚀 APPLE-GRADE QA VALIDATION SUITE');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
      
      try {
        const results = await qaValidator.runFullValidation();
        
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        qaValidator.printReport();
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        // Log performance budget
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        performanceBudget.logReport();
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        const summary = qaValidator.generateSummary();
        if (summary.overallPassed) {
          console.log('\n✅ 🎉 ALL CRITICAL TESTS PASSED - APP STORE READY!\n');
          console.log(`%c✨ ${summary.passed}/${summary.total} tests passed`, 'color: #4ade80; font-size: 16px; font-weight: bold;');
        } else {
          console.warn(`\n❌ ${summary.criticalFailures} CRITICAL FAILURE(S) - REVIEW REQUIRED\n`);
          console.log(`%c⚠️ ${summary.passed}/${summary.total} tests passed`, 'color: #f59e0b; font-size: 16px; font-weight: bold;');
          console.log('\nRemediation tasks logged above. Fix critical issues before deployment.');
        }
        
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
      } catch (error) {
        console.error('❌ QA Validation failed to run:', error);
        console.log('This may indicate a critical issue with the test framework.');
      }
    });
  }, 5000); // Wait 5s for app to fully settle and get accurate FPS
  
  // Continuous performance monitoring
  let lowFpsCount = 0;
  setInterval(() => {
    const fps = performanceBudget.getFPS();
    if (fps < 55 && fps > 0) {
      lowFpsCount++;
      console.warn(`⚠️ Low FPS detected: ${fps}fps (Warning #${lowFpsCount})`);
      
      if (lowFpsCount >= 3) {
        console.error('🚨 PERFORMANCE ISSUE: Sustained low FPS detected!');
        performanceBudget.logReport();
        lowFpsCount = 0; // Reset counter
      }
    } else if (fps >= 58) {
      lowFpsCount = 0; // Reset on good performance
    }
  }, 10000); // Check every 10 seconds
  
  // Log when QA validator is ready
  console.log('✅ QA Validation Suite initialized. Tests will run in 3 seconds...');
}
