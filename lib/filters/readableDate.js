const { DateTime } = require('luxon');

module.exports = (date, format = 'LLL d, yyyy') =>
  DateTime.fromJSDate(date, { zone: 'utc' }).toFormat(format);
