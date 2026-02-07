const generateUserId = (gender = 'U') => {
  const prefix =
    gender === 'Male' ? 'MATM' :
    gender === 'Female' ? 'MATF' :
    'MATU';

  const random = Math.floor(100000 + Math.random() * 900000); // ensures 6 digits
  return `${prefix}${random}`;
};

module.exports = generateUserId;
