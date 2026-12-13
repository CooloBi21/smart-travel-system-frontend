import test from 'node:test';
import assert from 'node:assert/strict';
import { forecastDisplay, formatExpectedBookings, formatForecastDate } from '../src/pages/forecast-display.js';
const ready = (scope='PLATFORM', companyId=null, bookings=150, zeroDays=58) => ({
  status:'READY',source:'DATA04_SYNTHETIC_ONLY',scope,companyId,model:'HISTORICAL_MEAN',quality:'EXPERIMENTAL_LOW_RELIABILITY',timezone:'Asia/Ho_Chi_Minh',asOf:'2026-12-06',horizonDays:7,
  coverage:{start:'2026-07-01',end:'2026-12-06',days:159},history:{bookings,zeroDays},
  forecast:{start:'2026-12-07',end:'2026-12-13',expectedBookings:Number((bookings*7/159).toFixed(6)),daily:Array.from({length:7},(_,i)=>({date:`2026-12-${String(7+i).padStart(2,'0')}`,expectedBookings:Number((bookings/159).toFixed(6))}))}
});
test('platform forecast and decimal display',()=>{const result=forecastDisplay(ready(),'PLATFORM');assert.equal(result.status,'READY');assert.equal(formatExpectedBookings(result.forecast.expectedBookings),'6,60');});
test('company forecast is scoped',()=>{const result=forecastDisplay(ready('COMPANY',1,18,141),'COMPANY');assert.equal(result.status,'READY');assert.equal(formatExpectedBookings(result.forecast.expectedBookings),'0,79');assert.equal(forecastDisplay(ready(),'COMPANY').status,'UNAVAILABLE');});
test('disabled is distinct from zero demand',()=>{assert.equal(forecastDisplay({status:'DISABLED',forecast:null},'PLATFORM').status,'DISABLED');});
test('insufficient data is distinct from zero demand',()=>{assert.equal(forecastDisplay({status:'INSUFFICIENT_DATA',source:'DATA04_SYNTHETIC_ONLY',scope:'COMPANY',companyId:2,forecast:null},'COMPANY').status,'INSUFFICIENT_DATA');});
test('unavailable and malformed response',()=>{for(const v of [null,{}, {status:'UNAVAILABLE',forecast:null}])assert.equal(forecastDisplay(v,'PLATFORM').status,'UNAVAILABLE');});
test('reject changed date, source and missing daily values',()=>{for(const change of [{asOf:'2026-12-13'},{source:'REAL'},{forecast:null},{horizonDays:30}])assert.equal(forecastDisplay({...ready(),...change},'PLATFORM').status,'UNAVAILABLE');const v=ready();v.forecast.daily[0].expectedBookings=null;assert.equal(forecastDisplay(v,'PLATFORM').status,'UNAVAILABLE');});
test('reject contradictory forecast total',()=>{const v=ready();v.forecast.expectedBookings=0;assert.equal(forecastDisplay(v,'PLATFORM').status,'UNAVAILABLE');});
test('missing numbers never become zero; dates remain calendar dates',()=>{for(const v of [null,undefined,'',NaN,-1])assert.equal(formatExpectedBookings(v),'—');assert.equal(formatExpectedBookings(0),'0,00');assert.equal(formatForecastDate('2026-12-07'),'07/12/2026');});
