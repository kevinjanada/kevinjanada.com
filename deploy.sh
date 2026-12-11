#!/bin/bash

tar czf - -C public . | ssh t430 'sudo tar xzf - -C /var/www/html/ && sudo chown -R www-data:www-data /var/www/html/'
