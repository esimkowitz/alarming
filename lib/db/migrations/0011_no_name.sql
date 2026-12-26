-- Hand-written: an alarm that nobody named was saved as Alarm, just like one that is called that.
UPDATE `alarms` SET `label` = '' WHERE `label` = 'Alarm';
