import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
export class AppResolver {
	@Query(() => String)
	public sayHello(): string {
		return 'GraphQL API Server';
	}

	@Query(() => String)
	public greet(): string {
		return 'My name is Deen';
	}
}
