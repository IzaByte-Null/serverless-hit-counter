import json
import os
import sys

import boto3
import pytest
from moto import mock_aws

os.environ['AWS_DEFAULT_REGION'] = 'us-east-1'
os.environ['TABLE_NAME'] = 'hits_counter'
os.environ['COUNTER_KEY'] = 'hits'
os.environ['ATTRIBUTE_NAME'] = 'counter'

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../lambda')))
from handler import lambda_handler


@pytest.fixture(scope='function')
def dynamodb_table():
    with mock_aws():
        boto3.resource('dynamodb', region_name='us-east-1').create_table(
            TableName='hits_counter',
            KeySchema=[{'AttributeName': 'id', 'KeyType': 'HASH'}],
            AttributeDefinitions=[{'AttributeName': 'id', 'AttributeType': 'S'}],
            BillingMode='PAY_PER_REQUEST',
        )
        yield


def test_incrementa_contador(dynamodb_table):
    r1 = lambda_handler({}, {})
    assert r1['statusCode'] == 200
    assert json.loads(r1['body'])['hits'] == 1

    r2 = lambda_handler({}, {})
    assert r2['statusCode'] == 200
    assert json.loads(r2['body'])['hits'] == 2


def test_erro_sem_variavel_de_ambiente(dynamodb_table):
    original = os.environ.pop('ATTRIBUTE_NAME', None)
    try:
        r = lambda_handler({}, {})
        assert r['statusCode'] == 500
        assert 'error' in json.loads(r['body'])
    finally:
        if original:
            os.environ['ATTRIBUTE_NAME'] = original
