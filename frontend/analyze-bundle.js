const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔍 Analyzing bundle size and performance...\n');

try {
  // Build the project
  console.log('📦 Building project...');
  execSync('npm run build', { stdio: 'inherit' });
  
  // Analyze bundle size
  console.log('\n📊 Analyzing bundle size...');
  execSync('npx @next/bundle-analyzer', { stdio: 'inherit' });
  
  console.log('\n✅ Bundle analysis complete!');
  console.log('💡 Performance tips:');
  console.log('   - Use dynamic imports for large components');
  console.log('   - Implement code splitting for routes');
  console.log('   - Optimize images with Next.js Image component');
  console.log('   - Use React.memo for expensive components');
  console.log('   - Implement virtual scrolling for large lists');
  
} catch (error) {
  console.error('❌ Error during analysis:', error.message);
  process.exit(1);
} 