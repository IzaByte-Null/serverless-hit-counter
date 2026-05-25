import boto3
import json
import os


def lambda_handler(event, context):
    try:
        dynamodb = boto3.resource('dynamodb')
        table = dynamodb.Table(os.environ['TABLE_NAME'])
        counter_key = os.environ['COUNTER_KEY']
        attribute_name = os.environ['ATTRIBUTE_NAME']

        response = table.update_item(
            Key={'id': counter_key},
            UpdateExpression='ADD #attr :val',
            ExpressionAttributeNames={'#attr': attribute_name},
            ExpressionAttributeValues={':val': 1},
            ReturnValues='UPDATED_NEW',
        )

        count = int(response['Attributes'][attribute_name])

        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json',
            },
            'body': json.dumps({'hits': count}),
        }

    except KeyError as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json'},
            'body': json.dumps({'error': f'env var ausente: {str(e)}'}),
        }

    except Exception as e:
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json'},
            'body': json.dumps({'error': str(e)}),
        }
