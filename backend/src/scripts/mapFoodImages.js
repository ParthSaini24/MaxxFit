const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from backend/.env
dotenv.config({ path: path.join(__dirname, '../../.env') });

const mongoose = require('mongoose');
const Food = require('../models/Food');

const ALIASES = [
  ['soya', 'soy'],
  ['vegetable', 'veg'],
  ['mixed', 'mix'],
  ['parantha', 'paratha'],
  ['gobhi', 'gobi'],
  ['broccolli', 'broccoli'],
  ['chickpeas', 'chole'],
  ['chickpea', 'chole'],
  ['cottage cheese', 'paneer'],
  ['kidney beans', 'rajma'],
  ['black gram', 'urad dal'],
  ['green gram', 'moong dal'],
  ['bengal gram', 'chana dal'],
  ['bottle gourd', 'lauki'],
  ['lady finger', 'okra'],
  ['ladyfinger', 'okra'],
  ['corn', 'maize']
];

/**
 * Clean string to alphanumeric key for exact matching
 */
function toAlphaKey(str) {
  if (!str) return '';
  let clean = str.replace(/\.(png|jpg|jpeg|webp|gif|svg)$/i, '');
  clean = clean.toLowerCase();
  clean = clean.replace(/\([^)]*\)/g, ''); // strip parenthetical text
  clean = clean.replace(/[^a-z0-9]/g, '');
  return clean;
}

/**
 * Generate variants with aliases
 */
function getAlphaVariants(str) {
  const alpha = toAlphaKey(str);
  const variants = new Set([alpha]);

  for (const [a1, a2] of ALIASES) {
    const k1 = toAlphaKey(a1);
    const k2 = toAlphaKey(a2);
    if (alpha.includes(k1)) variants.add(alpha.replace(k1, k2));
    if (alpha.includes(k2)) variants.add(alpha.replace(k2, k1));
  }
  return Array.from(variants);
}

/**
 * Recursively scans directory for image files
 */
function scanDirectoryRecursively(dirPath, fileList = []) {
  if (!fs.existsSync(dirPath)) return fileList;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      scanDirectoryRecursively(fullPath, fileList);
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif'].includes(ext)) {
        fileList.push(fullPath);
      }
    }
  }
  return fileList;
}

async function runMappingEngine() {
  const startTime = new Date();
  const startTimeIso = startTime.toISOString();
  const isApply = process.argv.includes('--apply');
  const isDryRun = !isApply;

  console.log('====================================================');
  console.log('   MAXXFIT FOOD DATABASE PRUNING & IMAGE ENGINE    ');
  console.log('====================================================');
  console.log(`  Execution Mode: ${isApply ? '[APPLY MODE] (Changes WILL be committed to DB)' : '[DRY RUN MODE] (Preview only, NO DB changes)'}`);
  console.log(`  Start Time:     ${startTimeIso}`);
  console.log('====================================================\n');

  // 1. Locate public food images folder
  const publicDir = path.join(__dirname, '../../../frontend/public');
  const imagesFolder = path.join(publicDir, 'images');

  if (!fs.existsSync(imagesFolder)) {
    console.error(`[Error] Images directory not found at ${imagesFolder}`);
    process.exit(1);
  }

  const imageAbsPaths = scanDirectoryRecursively(imagesFolder);
  console.log(`[Scan] Found ${imageAbsPaths.length} local food image files in ${imagesFolder}`);

  const imageMapList = [];
  const imageUsage = new Map();

  for (const abs of imageAbsPaths) {
    const filename = path.basename(abs);
    const relPath = `/${path.relative(publicDir, abs).replace(/\\/g, '/')}`;
    const variants = getAlphaVariants(filename);

    const imgObj = {
      absPath: abs,
      relPath,
      filename,
      variants
    };
    imageMapList.push(imgObj);
    imageUsage.set(relPath, 0);
  }

  // 2. Connect to Database
  const remoteUri = process.env.MONGO_URI;
  const localUri = 'mongodb://127.0.0.1:27017/maxxfit';
  let connected = false;

  if (remoteUri) {
    try {
      console.log('[DB] Connecting to Remote MongoDB Atlas...');
      await mongoose.connect(remoteUri, { serverSelectionTimeoutMS: 5000 });
      console.log('[DB] Connected to Remote Atlas MongoDB.');
      connected = true;
    } catch (err) {
      console.warn(`[DB Warning] Remote connection failed: ${err.message}`);
    }
  }

  if (!connected) {
    try {
      console.log('[DB] Connecting to Local MongoDB...');
      await mongoose.connect(localUri, { serverSelectionTimeoutMS: 3000 });
      console.log('[DB] Connected to Local MongoDB.');
      connected = true;
    } catch (lerr) {
      console.error(`[DB Error] Could not connect to MongoDB: ${lerr.message}`);
      process.exit(1);
    }
  }

  // 3. Retrieve all food documents
  const allFoods = await Food.find({});
  const totalFoodsCount = allFoods.length;

  console.log(`[DB] Retrieved ${totalFoodsCount} food items from database.\n`);

  // 4. Categorize Foods into Keep (Matched) and Delete (Unmatched)
  const foodsToKeep = [];
  const foodsToDelete = [];

  for (const food of allFoods) {
    const foodVars = getAlphaVariants(food.name);
    let matchedImg = null;

    for (const imgObj of imageMapList) {
      for (const fv of foodVars) {
        if (imgObj.variants.includes(fv)) {
          matchedImg = imgObj;
          break;
        }
      }
      if (matchedImg) break;
    }

    if (matchedImg) {
      imageUsage.set(matchedImg.relPath, (imageUsage.get(matchedImg.relPath) || 0) + 1);
      foodsToKeep.push({
        foodDocument: food,
        foodId: food._id,
        foodName: food.name,
        category: food.category,
        previousUrl: food.imageUrl || '',
        matchedUrl: matchedImg.relPath,
        matchedFilename: matchedImg.filename
      });
    } else {
      foodsToDelete.push({
        foodDocument: food,
        foodId: food._id,
        foodName: food.name,
        category: food.category,
        previousUrl: food.imageUrl || ''
      });
    }
  }

  const keptCount = foodsToKeep.length;
  const deletedCount = foodsToDelete.length;
  const unusedImages = Array.from(imageUsage.entries())
    .filter(([_, count]) => count === 0)
    .map(([relPath]) => path.basename(relPath));

  // 5. PRE-EXECUTION SAFETY SUMMARY
  console.log('====================================================');
  console.log('             PRE-EXECUTION SAFETY SUMMARY           ');
  console.log('====================================================');
  console.log(`  Total Foods in Database:    ${totalFoodsCount}`);
  console.log(`  Total Images Found:         ${imageAbsPaths.length}`);
  console.log(`  Foods to be KEPT (Matched): ${keptCount} (${((keptCount/totalFoodsCount)*100).toFixed(1)}%)`);
  console.log(`  Foods to be DELETED:        ${deletedCount} (${((deletedCount/totalFoodsCount)*100).toFixed(1)}%)`);
  console.log(`  Unused Image Files:         ${unusedImages.length}`);
  console.log('====================================================\n');

  let updatedCount = 0;
  let status = 'SUCCESS';
  let transactionUsed = false;

  // 6. Execute Modifications or Dry-Run
  if (isDryRun) {
    console.log('[Notice] Running in --dry-run mode. Database operations were SKIPPED.');
  } else {
    console.log('[Executing] Applying updates and deletions to MongoDB...');

    const deleteIds = foodsToDelete.map(f => f.foodId);
    const updateOps = foodsToKeep.map(f => ({
      updateOne: {
        filter: { _id: f.foodId },
        update: { $set: { imageUrl: f.matchedUrl } }
      }
    }));

    // Attempt MongoDB Transaction Session
    let session = null;
    try {
      session = await mongoose.startSession();
      await session.withTransaction(async () => {
        if (updateOps.length > 0) {
          await Food.bulkWrite(updateOps, { session });
        }
        if (deleteIds.length > 0) {
          await Food.deleteMany({ _id: { $in: deleteIds } }, { session });
        }
      });
      transactionUsed = true;
      console.log('[Transaction] Successfully committed database modifications inside session transaction.');
    } catch (txError) {
      console.warn(`[Transaction Warning] Transactions not supported on this MongoDB setup (${txError.message}). Falling back to direct bulk operations...`);

      if (updateOps.length > 0) {
        const bulkRes = await Food.bulkWrite(updateOps);
        updatedCount = bulkRes.modifiedCount || updateOps.length;
      }
      if (deleteIds.length > 0) {
        await Food.deleteMany({ _id: { $in: deleteIds } });
      }
    } finally {
      if (session) await session.endSession();
    }

    updatedCount = keptCount;
    console.log(`[Execute Complete] Updated ${keptCount} documents and deleted ${deletedCount} unmatched food documents.`);
  }

  // 7. POST-EXECUTION VALIDATION
  const finalFoods = await Food.find({}).lean();
  const finalCount = finalFoods.length;
  const inconsistencies = [];

  if (isApply) {
    console.log('\n[Validation] Running post-execution validation on database documents...');
    for (const food of finalFoods) {
      if (!food.imageUrl || food.imageUrl.trim() === '') {
        inconsistencies.push({
          foodId: food._id,
          foodName: food.name,
          error: 'Missing imageUrl string'
        });
        continue;
      }

      // Verify image file exists on disk
      const relClean = food.imageUrl.replace(/^\//, '');
      const expectedAbsPath = path.join(publicDir, relClean);
      if (!fs.existsSync(expectedAbsPath)) {
        inconsistencies.push({
          foodId: food._id,
          foodName: food.name,
          imageUrl: food.imageUrl,
          error: `File not found on disk: ${expectedAbsPath}`
        });
      }
    }

    if (inconsistencies.length === 0) {
      console.log('  [PASS] 100% of remaining foods have valid imageUrl and matching files on disk!');
    } else {
      console.error(`  [FAIL] Found ${inconsistencies.length} validation inconsistencies!`);
      status = 'PARTIAL_FAILURE';
    }
  }

  // 8. Execution Timing & Summary Logs
  const endTime = new Date();
  const durationMs = endTime.getTime() - startTime.getTime();

  console.log('\n====================================================');
  console.log('             FINAL EXECUTION LOG                    ');
  console.log('====================================================');
  console.log(`  Execution Mode:         ${isApply ? 'APPLY' : 'DRY RUN'}`);
  console.log(`  Start Time:             ${startTimeIso}`);
  console.log(`  End Time:               ${endTime.toISOString()}`);
  console.log(`  Duration:               ${durationMs} ms (${(durationMs/1000).toFixed(2)} seconds)`);
  console.log(`  Foods Updated:          ${isApply ? keptCount : 0} (Preview: ${keptCount})`);
  console.log(`  Foods Deleted:          ${isApply ? deletedCount : 0} (Preview: ${deletedCount})`);
  console.log(`  Final Database Count:   ${finalCount}`);
  console.log(`  Transaction Supported:  ${transactionUsed ? 'YES' : 'NO / Direct Bulk'}`);
  console.log(`  Validation Status:      ${isApply ? (inconsistencies.length === 0 ? 'PASSED (0 Errors)' : `FAILED (${inconsistencies.length} Errors)`) : 'SKIPPED (Dry-Run)'}`);
  console.log(`  Overall Status:         ${status}`);
  console.log('====================================================\n');

  // 9. Save Markdown and JSON Reports
  const scratchDir = path.join(__dirname, '../../../scratch');
  if (!fs.existsSync(scratchDir)) {
    fs.mkdirSync(scratchDir, { recursive: true });
  }

  const jsonReportPath = path.join(scratchDir, 'mapping_report.json');
  const mdReportPath = path.join(scratchDir, 'mapping_report.md');

  const reportData = {
    executionLog: {
      mode: isApply ? 'APPLY' : 'DRY RUN',
      startTime: startTimeIso,
      endTime: endTime.toISOString(),
      durationMs,
      status,
      transactionUsed
    },
    summary: {
      totalFoodsInitial: totalFoodsCount,
      totalImagesAvailable: imageAbsPaths.length,
      foodsKept: keptCount,
      foodsDeleted: deletedCount,
      finalDatabaseCount: finalCount,
      unusedImagesCount: unusedImages.length,
      validationErrorsCount: inconsistencies.length
    },
    unusedImages,
    inconsistencies,
    foodsKeptList: foodsToKeep.map(f => ({
      foodId: f.foodId,
      name: f.foodName,
      category: f.category,
      imageUrl: f.matchedUrl,
      filename: f.matchedFilename
    })),
    foodsDeletedList: foodsToDelete.map(f => ({
      foodId: f.foodId,
      name: f.foodName,
      category: f.category
    }))
  };

  fs.writeFileSync(jsonReportPath, JSON.stringify(reportData, null, 2), 'utf8');

  let mdContent = `# Food Database Pruning & Mapping Execution Report

**Execution Mode**: \`${isApply ? 'APPLY' : 'DRY RUN'}\`  
**Timestamp**: ${startTimeIso}  
**Duration**: ${durationMs} ms  
**Status**: **${status}**  

---

## Executive Summary

| Metric | Value |
| :--- | :---: |
| **Initial Foods in Database** | ${totalFoodsCount} |
| **Total Local Images Found** | ${imageAbsPaths.length} |
| **Foods Kept & Updated** | **${keptCount}** |
| **Foods Deleted from Database** | **${deletedCount}** |
| **Final Foods Count in Database** | **${finalCount}** |
| **Unused Image Files** | ${unusedImages.length} |
| **Validation Inconsistencies** | **${inconsistencies.length}** |

---

## Sample Kept Foods & Matched Images

| Food Name | Category | Assigned \`imageUrl\` |
| :--- | :--- | :--- |
`;

  foodsToKeep.slice(0, 20).forEach(f => {
    mdContent += `| ${f.foodName} | ${f.category} | \`${f.matchedUrl}\` |\n`;
  });

  mdContent += `\n---

## Sample Deleted Foods

| Food Name | Category | Status |
| :--- | :--- | :--- |
`;

  foodsToDelete.slice(0, 20).forEach(f => {
    mdContent += `| ${f.foodName} | ${f.category} | ${isApply ? 'Deleted' : 'Pending Delete (Dry-Run)'} |\n`;
  });

  if (unusedImages.length > 0) {
    mdContent += `\n---\n\n## Unmatched Local Images (${unusedImages.length})\n\n`;
    unusedImages.forEach(img => {
      mdContent += `- \`${img}\`\n`;
    });
  }

  fs.writeFileSync(mdReportPath, mdContent, 'utf8');

  console.log(`[Report] Saved JSON report to: ${jsonReportPath}`);
  console.log(`[Report] Saved Markdown report to: ${mdReportPath}`);

  await mongoose.disconnect();
  console.log('\n[Done] Food database pruning & image alignment finished!');
}

runMappingEngine().catch(err => {
  console.error('[Fatal Error]', err);
  process.exit(1);
});
