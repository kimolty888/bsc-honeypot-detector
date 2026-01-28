const axios = require('axios');

// BSC RPC节点
const BSC_RPC = 'https://bsc-dataseed.binance.org/';

// Honeypot检测API（使用Honeypot.is API）
const HONEYPOT_API = 'https://api.honeypot.is/v2/IsHoneypot';

// 检测代币是否为貔貅
async function checkHoneypot(tokenAddress) {
  try {
    console.log(`🔍 正在检测代币: ${tokenAddress}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━');
    
    // 调用Honeypot.is API
    const response = await axios.get(`${HONEYPOT_API}?address=${tokenAddress}&chainID=56`, {
      timeout: 15000
    });
    
    const data = response.data;
    
    if (!data) {
      console.log('❌ 无法获取代币信息');
      return { safe: false, error: '无法获取代币信息' };
    }
    
    // 解析结果
    const token = data.token || {};
    const honeypotResult = data.honeypotResult || {};
    const simulationSuccess = data.simulationSuccess;
    const simulationError = data.simulationError;
    
    // 显示代币信息
    console.log(`代币符号: ${token.symbol || '未知'}`);
    console.log(`代币名称: ${token.name || '未知'}`);
    console.log('');
    
    // 检测结果
    let isHoneypot = honeypotResult.isHoneypot;
    
    if (simulationSuccess === false) {
      console.log(`❌ 模拟交易失败: ${simulationError || '未知错误'}`);
      isHoneypot = true;
    }
    
    // 买入检测
    const buyTax = data.buyTax || 0;
    if (data.simulationResult && data.simulationResult.buySuccess === false) {
      console.log('❌ 买入测试: 失败 (无法买入)');
      isHoneypot = true;
    } else {
      console.log(`✅ 买入测试: 成功 ${buyTax > 0 ? `(税率: ${buyTax}%)` : ''}`);
    }
    
    // 卖出检测
    const sellTax = data.sellTax || 0;
    if (data.simulationResult && data.simulationResult.sellSuccess === false) {
      console.log('❌ 卖出测试: 失败 ⚠️ 貔貅盘特征！');
      isHoneypot = true;
    } else {
      console.log(`✅ 卖出测试: 成功 ${sellTax > 0 ? `(税率: ${sellTax}%)` : ''}`);
    }
    
    // 其他风险检查
    const flags = [];
    if (buyTax > 25) flags.push(`买入税率过高(${buyTax}%)`);
    if (sellTax > 25) flags.push(`卖出税率过高(${sellTax}%)`);
    if (data.transferTax > 10) flags.push(`转账税率过高(${data.transferTax}%)`);
    
    console.log('');
    
    if (isHoneypot) {
      console.log('🚨 结论: 是貔貅盘！不要交易！');
      return { safe: false, isHoneypot: true, flags };
    } else if (flags.length > 0) {
      console.log(`⚠️ 结论: 可以交易，但存在风险: ${flags.join(', ')}`);
      return { safe: true, warning: true, flags };
    } else {
      console.log('✅ 结论: 安全，可以交易');
      return { safe: true, isHoneypot: false };
    }
    
  } catch (error) {
    console.error('❌ 检测失败:', error.message);
    if (error.response) {
      console.error('API响应:', error.response.status, error.response.statusText);
    }
    return { safe: false, error: error.message };
  }
}

// 主程序
async function main() {
  const tokenAddress = process.argv[2];
  
  if (!tokenAddress) {
    console.log('🍯 BSC Honeypot Detector v1.0');
    console.log('');
    console.log('用法: node index.js <代币合约地址>');
    console.log('');
    console.log('示例:');
    console.log('  node index.js 0x55d398326f99059fF775485246999027B3197955');
    console.log('');
    process.exit(0);
  }
  
  // 验证地址格式
  if (!tokenAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
    console.log('❌ 无效的BSC地址格式');
    process.exit(1);
  }
  
  await checkHoneypot(tokenAddress);
}

if (require.main === module) {
  main();
}

module.exports = { checkHoneypot };
